package br.com.abc.macsim;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.ConnectException;
import java.net.HttpURLConnection;
import java.net.NoRouteToHostException;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

import javax.net.ssl.SSLException;

/**
 * Real auto-update: asks the GitHub API for the latest release of the public
 * repository, compares it with the installed version, downloads the APK asset
 * into the app cache, verifies it (HTTPS only, non-HTML content, expected
 * size, ZIP/APK magic bytes and SHA-256 when GitHub reports a digest) and
 * opens Android's package installer for it.
 *
 * Robustness contract: the UI only ever receives clear pt-BR messages.
 * Raw exception text, HTTP response bodies (which may be an HTML error or
 * captive-portal page) and raw HTML/markdown release notes are never exposed.
 * Transient failures (5xx, timeout, dropped connection) are retried a couple
 * of times with backoff; permanent ones (404, rate limit, bad file) are not.
 */
public final class Updater {
    public static final String API_LATEST = "https://api.github.com/repos/" + BuildConfig.GITHUB_REPO + "/releases/latest";
    private static final String UA = "Mamute/" + BuildConfig.VERSION_NAME;

    private static final int CHECK_ATTEMPTS = 3;      // 1 try + up to 2 retries (transient only)
    private static final int DOWNLOAD_ATTEMPTS = 2;   // 1 try + 1 retry (transient only; avoids re-burning data)
    private static final int MAX_REDIRECTS = 5;
    private static final int MAX_NOTES_CHARS = 2000;
    private static final long MAX_RESPONSE_BYTES = 4L * 1024 * 1024;
    private static final long MAX_APK_BYTES = 2L * 1024 * 1024 * 1024;

    // Last successful check(), so the legacy 3-arg download() can still
    // validate the expected size/digest without a Bridge/JS signature change.
    private static volatile String lastApkUrl = "";
    private static volatile long lastApkSize = 0;
    private static volatile String lastDigest = "";

    public interface Listener {
        void onEvent(JSONObject event);
    }

    /** Internal failure carrying only a safe, user-facing pt-BR message. */
    private static final class Fail extends Exception {
        final String code;
        final int http;
        final boolean retryable;
        final long retryAfterSeconds;

        Fail(String code, String userMessage, boolean retryable) {
            this(code, userMessage, retryable, 0, 0);
        }

        Fail(String code, String userMessage, boolean retryable, int http, long retryAfterSeconds) {
            super(userMessage);
            this.code = code;
            this.retryable = retryable;
            this.http = http;
            this.retryAfterSeconds = retryAfterSeconds;
        }
    }

    private Updater() {}

    public static File updatesDir(Context ctx) {
        File d = new File(ctx.getCacheDir(), "updates");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    // ------------------------------------------------------------------ check

    public static JSONObject check() {
        Fail last = null;
        for (int attempt = 1; attempt <= CHECK_ATTEMPTS; attempt++) {
            try {
                return checkOnce();
            } catch (Fail f) {
                last = f;
                if (!f.retryable || attempt == CHECK_ATTEMPTS) break;
                if (!sleepBackoff(attempt)) break;
            } catch (Exception e) {
                // Never leak e.getMessage(): it can embed an HTML body snippet.
                last = mapNetworkError(e, "verificar");
                if (!last.retryable || attempt == CHECK_ATTEMPTS) break;
                if (!sleepBackoff(attempt)) break;
            }
        }
        JSONObject out = new JSONObject();
        try {
            out.put("event", "check");
            out.put("ok", false);
            out.put("currentVersion", BuildConfig.VERSION_NAME);
            out.put("hasUpdate", false);
            out.put("apkMissing", false);
            putFail(out, last, "Não foi possível verificar as atualizações agora. Tente novamente mais tarde.");
        } catch (Exception ignored) {}
        return out;
    }

    private static JSONObject checkOnce() throws Fail {
        HttpURLConnection c = null;
        try {
            // Manual redirects (e.g. renamed repo): every hop must stay HTTPS.
            String current = API_LATEST;
            int code = 0;
            for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
                c = openHttps(current);
                c.setConnectTimeout(10000);
                c.setReadTimeout(15000);
                c.setRequestProperty("Accept", "application/vnd.github+json");
                c.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
                code = c.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = c.getHeaderField("Location");
                    c.disconnect();
                    c = null;
                    if (loc == null || loc.trim().isEmpty() || hop == MAX_REDIRECTS) throw invalidResponse();
                    URL next;
                    try {
                        next = new URL(new URL(current), loc.trim());
                    } catch (Exception e) {
                        throw invalidResponse();
                    }
                    if (!"https".equalsIgnoreCase(next.getProtocol())) throw invalidResponse();
                    current = next.toString();
                    continue;
                }
                break;
            }
            if (c == null) throw invalidResponse();
            if (code != 200) throw httpFail(c, code, true);
            rejectHtml(c);
            String body = readTextBounded(c.getInputStream(), MAX_RESPONSE_BYTES);
            String trimmed = body.trim();
            if (!trimmed.startsWith("{")) throw invalidResponse();
            JSONObject rel;
            try {
                rel = new JSONObject(trimmed);
            } catch (Exception e) {
                throw invalidResponse();
            }
            String tag = cleanVersion(rel.optString("tag_name", ""));
            String version = (tag.startsWith("v") || tag.startsWith("V")) ? tag.substring(1) : tag;
            if (version.isEmpty() || !hasDigit(version)) throw invalidResponse();

            JSONObject apk = pickApk(rel.optJSONArray("assets"));
            String apkUrl = apk == null ? "" : apk.optString("browser_download_url", "").trim();
            long apkSize = apk == null ? 0 : apk.optLong("size", 0);
            String digest = apk == null ? "" : cleanDigest(apk.optString("digest", ""));
            boolean apkUsable = apk != null && isHttpsUrl(apkUrl) && apkSize > 0;
            boolean apkMissing = !apkUsable;
            boolean hasUpdate = compareVersions(version, BuildConfig.VERSION_NAME) > 0;

            if (apkUsable) {
                lastApkUrl = apkUrl;
                lastApkSize = apkSize;
                lastDigest = digest;
            }

            JSONObject out = new JSONObject();
            out.put("event", "check");
            out.put("ok", true);
            out.put("latestVersion", version);
            out.put("latestTag", tag);
            out.put("notes", sanitizeNotes(rel.optString("body", "")));
            out.put("publishedAt", cleanShort(rel.optString("published_at", ""), 40));
            String htmlUrl = rel.optString("html_url", "").trim();
            out.put("htmlUrl", isHttpsUrl(htmlUrl) ? htmlUrl : "");
            out.put("currentVersion", BuildConfig.VERSION_NAME);
            out.put("hasUpdate", hasUpdate);
            out.put("apkMissing", apkMissing);
            // Always emit these (empty when missing) so a newer JS can clear
            // any stale download target from a previous check.
            out.put("apkUrl", apkUsable ? apkUrl : "");
            out.put("apkName", apkUsable ? sanitizeName(apk.optString("name", "update.apk")) : "");
            out.put("apkSize", apkUsable ? apkSize : 0);
            out.put("digest", apkUsable ? digest : "");
            if (hasUpdate && apkMissing) {
                String msg = "A versão " + version + " já foi publicada, mas ainda está sem o APK para baixar. "
                        + "Tente novamente mais tarde.";
                out.put("warning", msg);
                out.put("error", msg);
                out.put("errorCode", "apk_missing");
            }
            return out;
        } catch (Fail f) {
            throw f;
        } catch (Exception e) {
            throw mapNetworkError(e, "verificar");
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** Prefers Mamute-*.apk, then ABC-*.apk, then any other .apk asset. */
    private static JSONObject pickApk(JSONArray assets) {
        if (assets == null) return null;
        JSONObject best = null;
        int bestRank = Integer.MAX_VALUE;
        for (int i = 0; i < assets.length(); i++) {
            JSONObject a = assets.optJSONObject(i);
            if (a == null) continue;
            String name = a.optString("name", "");
            if (!name.toLowerCase(Locale.US).endsWith(".apk")) continue;
            int rank = name.startsWith("Mamute-") ? 0 : (name.startsWith("ABC-") ? 1 : 2);
            if (rank < bestRank) {
                bestRank = rank;
                best = a;
            }
        }
        return best;
    }

    // --------------------------------------------------------------- download

    /** Legacy entry point kept for Bridge/JS compatibility. */
    public static void download(Context ctx, String url, String name, String digest, Listener l) {
        download(ctx, url, name, digest, 0, l);
    }

    /**
     * @param expectedSize exact APK size in bytes when known (0 = unknown;
     *                     falls back to the size from the last check() when
     *                     the URL matches it).
     */
    public static void download(Context ctx, String url, String name, String digest, long expectedSize, Listener l) {
        String safe = sanitizeName(name);
        Fail last = null;
        for (int attempt = 1; attempt <= DOWNLOAD_ATTEMPTS; attempt++) {
            try {
                JSONObject ev = downloadOnce(ctx, url, safe, digest, expectedSize, l);
                emit(l, ev);
                return;
            } catch (Fail f) {
                last = f;
                if (!f.retryable || attempt == DOWNLOAD_ATTEMPTS) break;
                if (!sleepBackoff(attempt)) break;
            } catch (Exception e) {
                last = mapNetworkError(e, "baixar");
                if (!last.retryable || attempt == DOWNLOAD_ATTEMPTS) break;
                if (!sleepBackoff(attempt)) break;
            }
        }
        JSONObject ev = new JSONObject();
        try {
            ev.put("event", "downloaded");
            ev.put("ok", false);
            ev.put("name", safe);
            putFail(ev, last, "Falha no download. Tente novamente.");
        } catch (Exception ignored) {}
        emit(l, ev);
    }

    private static JSONObject downloadOnce(Context ctx, String url, String safe, String digest,
                                           long expectedSize, Listener l) throws Fail {
        if (!isHttpsUrl(url == null ? "" : url.trim())) {
            throw new Fail("invalid_url",
                    "O endereço de download da atualização é inválido. Verifique as atualizações de novo.", false);
        }
        String target = url.trim();
        long expected = expectedSize > 0 ? expectedSize
                : (target.equals(lastApkUrl) ? lastApkSize : 0);
        String wantDigest = digest == null ? "" : digest.trim();
        if (wantDigest.isEmpty() && target.equals(lastApkUrl)) wantDigest = lastDigest;
        String expectedSha = parseSha256(wantDigest); // null = none/unknown algo; Fail = malformed sha256

        File dir = updatesDir(ctx);
        File out = new File(dir, safe);
        File tmp = new File(dir, safe + ".part");
        HttpURLConnection c = null;
        try {
            // Manual redirects: every hop must stay on HTTPS (no downgrade).
            String current = target;
            int code = 0;
            for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
                c = openHttps(current);
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                c.setRequestProperty("Accept", "application/octet-stream");
                code = c.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = c.getHeaderField("Location");
                    c.disconnect();
                    c = null;
                    if (loc == null || loc.trim().isEmpty() || hop == MAX_REDIRECTS) {
                        throw new Fail("invalid_response",
                                "O GitHub redirecionou o download de um jeito inesperado. Tente novamente mais tarde.", false);
                    }
                    URL next;
                    try {
                        next = new URL(new URL(current), loc.trim());
                    } catch (Exception e) {
                        throw new Fail("invalid_url",
                                "O endereço de download da atualização é inválido. Verifique as atualizações de novo.", false);
                    }
                    if (!"https".equalsIgnoreCase(next.getProtocol())) {
                        throw new Fail("invalid_url",
                                "O download foi redirecionado para um endereço não seguro e foi bloqueado.", false);
                    }
                    current = next.toString();
                    continue;
                }
                break;
            }
            if (c == null) throw invalidResponse();
            if (code != 200) throw httpFail(c, code, false);
            rejectHtml(c);

            long total = c.getContentLengthLong();
            if (total == 0) throw invalidFile();
            if (total > MAX_APK_BYTES || expected > MAX_APK_BYTES) {
                throw new Fail("too_large", "O arquivo da atualização é grande demais e foi bloqueado.", false);
            }
            if (expected > 0 && total > 0 && total != expected) {
                throw new Fail("size_mismatch",
                        "O tamanho do arquivo não confere com o esperado. Verifique as atualizações de novo.", false);
            }
            long need = expected > 0 ? expected : Math.max(total, 0);
            long free = dir.getUsableSpace();
            if (need > 0 && free > 0 && free < need + 1024 * 1024) {
                throw new Fail("no_space",
                        "Sem espaço livre suficiente para baixar a atualização. Libere espaço e tente de novo.", false);
            }

            MessageDigest md = MessageDigest.getInstance("SHA-256");
            long done = 0;
            byte[] magic = new byte[4];
            int magicLen = 0;
            try (InputStream in = c.getInputStream(); FileOutputStream fos = new FileOutputStream(tmp)) {
                byte[] buf = new byte[32768];
                long lastEmit = 0;
                int n;
                while ((n = in.read(buf)) > 0) {
                    if (magicLen < 4) {
                        int take = Math.min(4 - magicLen, n);
                        System.arraycopy(buf, 0, magic, magicLen, take);
                        magicLen += take;
                        if (magicLen == 4 && !isZipMagic(magic)) throw invalidFile();
                    }
                    fos.write(buf, 0, n);
                    md.update(buf, 0, n);
                    done += n;
                    if (done > MAX_APK_BYTES || (expected > 0 && done > expected)) {
                        throw new Fail("size_mismatch",
                                "O tamanho do arquivo não confere com o esperado. Verifique as atualizações de novo.", false);
                    }
                    long now = System.currentTimeMillis();
                    if (now - lastEmit > 120) {
                        lastEmit = now;
                        emitProgress(l, done, expected > 0 ? expected : Math.max(total, 0));
                    }
                }
            } catch (Fail f) {
                throw f;
            } catch (IOException e) {
                throw mapNetworkError(e, "baixar");
            }
            emitProgress(l, done, expected > 0 ? expected : (total > 0 ? total : done));

            if (done <= 0 || magicLen < 4 || !isZipMagic(magic)) throw invalidFile();
            if (total > 0 && done != total) {
                // Stream ended early: classic transient truncation, worth one retry.
                throw new Fail("incomplete",
                        "O download foi interrompido antes de terminar. Tente novamente.", true);
            }
            if (expected > 0 && done != expected) {
                throw new Fail("size_mismatch",
                        "O tamanho do arquivo não confere com o esperado. Verifique as atualizações de novo.", false);
            }
            String actual = hex(md.digest());
            if (expectedSha != null
                    && !MessageDigest.isEqual(expectedSha.getBytes(StandardCharsets.US_ASCII),
                                              actual.getBytes(StandardCharsets.US_ASCII))) {
                throw new Fail("digest_mismatch",
                        "O arquivo baixado não confere com a assinatura do GitHub e foi descartado. Tente baixar de novo.", false);
            }
            if (out.exists() && !out.delete()) {
                throw new Fail("save_failed", "Não foi possível salvar o APK baixado. Tente novamente.", false);
            }
            if (!tmp.renameTo(out) || out.length() != done) {
                throw new Fail("save_failed", "Não foi possível salvar o APK baixado. Tente novamente.", false);
            }
            JSONObject ev = new JSONObject();
            ev.put("event", "downloaded");
            ev.put("ok", true);
            ev.put("name", safe);
            ev.put("size", out.length());
            ev.put("sha256", actual);
            return ev;
        } catch (Fail f) {
            deleteQuietly(tmp);
            throw f;
        } catch (Exception e) {
            deleteQuietly(tmp);
            throw mapNetworkError(e, "baixar");
        } finally {
            if (c != null) c.disconnect();
        }
    }

    // ---------------------------------------------------------------- install

    public static boolean canInstall(Context ctx) {
        if (Build.VERSION.SDK_INT >= 26) return ctx.getPackageManager().canRequestPackageInstalls();
        return true;
    }

    /** Launches the system installer for a downloaded APK. Returns an event object describing what happened. */
    public static JSONObject install(Context ctx, String name) {
        JSONObject ev = new JSONObject();
        try {
            File apk = new File(updatesDir(ctx), sanitizeName(name));
            if (!apk.exists() || apk.length() <= 0 || !hasZipMagic(apk)) {
                ev.put("event", "install");
                ev.put("ok", false);
                ev.put("errorCode", "invalid_apk");
                ev.put("error", "O APK baixado está incompleto ou inválido. Baixe a atualização de novo.");
                return ev;
            }
            if (!canInstall(ctx)) {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
                ev.put("event", "install");
                ev.put("ok", false);
                ev.put("needPermission", true);
                ev.put("error", "Permita \"Instalar apps desconhecidos\" para o Mamute e toque em Instalar novamente.");
                return ev;
            }
            Uri uri = new Uri.Builder().scheme("content").authority(ApkProvider.AUTHORITY).appendPath(apk.getName()).build();
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            i.setClipData(ClipData.newRawUri("apk", uri));
            ctx.startActivity(i);
            ev.put("event", "install");
            ev.put("ok", true);
            return ev;
        } catch (Exception e) {
            try {
                ev.put("event", "install");
                ev.put("ok", false);
                ev.put("errorCode", "install_failed");
                ev.put("error", "Não foi possível abrir o instalador do Android. Tente novamente.");
            } catch (Exception ignored) {}
            return ev;
        }
    }

    // ------------------------------------------------------------- HTTP utils

    private static HttpURLConnection openHttps(String url) throws Fail {
        try {
            URL u = new URL(url);
            if (!"https".equalsIgnoreCase(u.getProtocol()) || u.getHost() == null || u.getHost().isEmpty()) {
                throw new Fail("invalid_url",
                        "O endereço da atualização é inválido. Verifique as atualizações de novo.", false);
            }
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            c.setRequestProperty("User-Agent", UA);
            return c;
        } catch (Fail f) {
            throw f;
        } catch (Exception e) {
            throw new Fail("invalid_url",
                    "O endereço da atualização é inválido. Verifique as atualizações de novo.", false);
        }
    }

    private static boolean isHttpsUrl(String url) {
        if (url == null || url.isEmpty()) return false;
        try {
            URL u = new URL(url);
            return "https".equalsIgnoreCase(u.getProtocol())
                    && u.getHost() != null && !u.getHost().isEmpty();
        } catch (Exception e) {
            return false;
        }
    }

    /** Maps an HTTP status to a safe pt-BR failure. The body is never read or shown. */
    private static Fail httpFail(HttpURLConnection c, int code, boolean isCheck) {
        long retryAfter = retryAfterSeconds(c);
        boolean rateLimited = code == 429
                || (code == 403 && (retryAfter > 0 || "0".equals(trim(c.getHeaderField("X-RateLimit-Remaining")))));
        if (code == 404) {
            return isCheck
                    ? new Fail("no_release",
                            "Nenhuma versão publicada ainda. Quando uma nova versão sair, ela aparece aqui.", false, code, 0)
                    : new Fail("not_found",
                            "O arquivo da atualização não foi encontrado no GitHub. Ele pode ter sido removido; verifique as atualizações de novo.", false, code, 0);
        }
        if (rateLimited) {
            String wait = retryAfter > 90
                    ? " Aguarde cerca de " + Math.max(1, Math.round(retryAfter / 60.0)) + " min e tente de novo."
                    : " Aguarde alguns minutos e tente de novo.";
            return new Fail("rate_limited",
                    "Muitas tentativas em pouco tempo (limite do GitHub)." + wait, false, code, retryAfter);
        }
        if (code == 403) {
            return new Fail("forbidden",
                    "O GitHub recusou a solicitação agora. Tente novamente mais tarde.", false, code, 0);
        }
        if (code == 408 || code == 425 || code >= 500) {
            return new Fail("server_error",
                    "O GitHub está com problema agora. Tente novamente em alguns minutos.", true, code, retryAfter);
        }
        return new Fail("http_error",
                "Não foi possível concluir agora (erro " + code + " do GitHub). Tente novamente mais tarde.", false, code, 0);
    }

    private static long retryAfterSeconds(HttpURLConnection c) {
        try {
            String v = trim(c.getHeaderField("Retry-After"));
            if (!v.isEmpty()) {
                long s = Long.parseLong(v);
                if (s > 0) return Math.min(s, 86400);
            }
            String reset = trim(c.getHeaderField("X-RateLimit-Reset"));
            if (!reset.isEmpty() && "0".equals(trim(c.getHeaderField("X-RateLimit-Remaining")))) {
                long diff = Long.parseLong(reset) - System.currentTimeMillis() / 1000;
                if (diff > 0) return Math.min(diff, 86400);
            }
        } catch (Exception ignored) {}
        return 0;
    }

    private static void rejectHtml(HttpURLConnection c) throws Fail {
        String ct = c.getContentType();
        if (ct == null) return;
        String low = ct.toLowerCase(Locale.US);
        if (low.contains("text/html") || low.contains("application/xhtml")) throw invalidResponse();
    }

    private static Fail invalidResponse() {
        return new Fail("invalid_response",
                "O GitHub respondeu de um jeito inesperado (pode ser uma rede Wi-Fi pedindo login). "
                        + "Confira a conexão e tente novamente.", false);
    }

    private static Fail invalidFile() {
        return new Fail("invalid_file",
                "O arquivo baixado não é um APK válido e foi descartado. Tente baixar de novo.", false);
    }

    /** Maps network exceptions to safe messages; raw messages are never shown. */
    private static Fail mapNetworkError(Exception e, String verb) {
        if (e instanceof Fail) return (Fail) e;
        if (e instanceof UnknownHostException || e instanceof NoRouteToHostException) {
            return new Fail("offline",
                    "Sem conexão com a internet. Confira o Wi-Fi ou os dados móveis e tente de novo.", true);
        }
        if (e instanceof SocketTimeoutException) {
            return new Fail("timeout",
                    "A conexão demorou demais para responder. Tente novamente.", true);
        }
        if (e instanceof SSLException) {
            return new Fail("ssl_error",
                    "A conexão segura falhou. Confira a data e a hora do aparelho e tente de novo.", false);
        }
        if (e instanceof ConnectException) {
            return new Fail("offline",
                    "Não foi possível conectar. Confira a internet e tente de novo.", true);
        }
        if (e instanceof IOException) {
            return new Fail("network_error",
                    "A conexão caiu no meio do caminho. Tente novamente.", true);
        }
        return new Fail("unknown",
                "Não foi possível " + verb + " agora. Tente novamente mais tarde.", false);
    }

    private static boolean sleepBackoff(int attempt) {
        try {
            Thread.sleep(attempt == 1 ? 800 : 2000);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private static void putFail(JSONObject out, Fail f, String fallback) throws Exception {
        if (f == null) {
            out.put("error", fallback);
            out.put("errorCode", "unknown");
            out.put("retryable", false);
            return;
        }
        out.put("error", f.getMessage());
        out.put("errorCode", f.code);
        out.put("retryable", f.retryable);
        if (f.http > 0) out.put("http", f.http);
        if (f.retryAfterSeconds > 0) out.put("retryAfterSeconds", f.retryAfterSeconds);
    }

    private static void emit(Listener l, JSONObject ev) {
        if (l == null) return;
        try { l.onEvent(ev); } catch (Exception ignored) {}
    }

    private static void emitProgress(Listener l, long done, long total) {
        try {
            JSONObject p = new JSONObject();
            p.put("event", "progress");
            p.put("downloaded", done);
            p.put("total", total);
            emit(l, p);
        } catch (Exception ignored) {}
    }

    private static String readTextBounded(InputStream in, long maxBytes) throws IOException, Fail {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        long total = 0;
        int n;
        while ((n = in.read(buf)) > 0) {
            total += n;
            if (total > maxBytes) throw invalidResponse();
            bos.write(buf, 0, n);
        }
        return new String(bos.toByteArray(), StandardCharsets.UTF_8);
    }

    // ---------------------------------------------------------- text cleaning

    /**
     * Release notes as plain text: HTML tags/entities and markdown syntax are
     * stripped, control characters removed, blank lines collapsed and the
     * result truncated, so the UI never shows raw HTML or markdown.
     */
    public static String sanitizeNotes(String raw) {
        if (raw == null) return "";
        String s = raw.replace("\r\n", "\n").replace('\r', '\n');
        s = s.replaceAll("(?is)<(script|style)[^>]*>.*?</\\1>", " ");
        s = s.replaceAll("(?i)<br\\s*/?>", "\n");
        s = s.replaceAll("(?i)</(p|div|li|h[1-6]|tr)>", "\n");
        s = s.replaceAll("(?i)<li[^>]*>", "• ");
        s = s.replaceAll("<[^>]*>", "");               // any remaining tag
        s = decodeEntities(s);
        s = s.replaceAll("!\\[([^\\]]*)\\]\\([^)]*\\)", "$1");   // image -> alt text
        s = s.replaceAll("\\[([^\\]]+)\\]\\([^)]*\\)", "$1");    // link -> label
        s = s.replaceAll("(?m)^\\s{0,3}#{1,6}\\s*", "");          // headings
        s = s.replaceAll("(?m)^\\s*>\\s?", "");                    // blockquote
        s = s.replaceAll("(?m)^\\s*([-*_])\\s*(\\1\\s*){2,}$", ""); // horizontal rule
        s = s.replaceAll("(?m)^\\s*[-*+]\\s+", "• ");              // list bullets
        s = s.replaceAll("```[a-zA-Z0-9_-]*", "");                 // code fences
        s = s.replace("**", "").replace("__", "").replace("`", "");
        s = s.replaceAll("(?<![A-Za-z0-9])[*_]([^*_\\n]+)[*_](?![A-Za-z0-9])", "$1");
        s = s.replace('<', '‹').replace('>', '›');                // no angle brackets survive
        s = s.replaceAll("[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]", "");
        s = s.replaceAll("[ \\t]+", " ");
        s = s.replaceAll("(?m)^ +| +$", "");
        s = s.replaceAll("\\n{3,}", "\n\n").trim();
        if (s.length() > MAX_NOTES_CHARS) {
            int cut = s.lastIndexOf('\n', MAX_NOTES_CHARS);
            if (cut < MAX_NOTES_CHARS / 2) cut = MAX_NOTES_CHARS;
            s = s.substring(0, cut).trim() + "\n…";
        }
        return s;
    }

    private static String decodeEntities(String s) {
        String out = s.replace("&nbsp;", " ")
                .replace("&quot;", "\"")
                .replace("&#39;", "'")
                .replace("&apos;", "'")
                .replace("&lt;", "‹")
                .replace("&gt;", "›");
        // Numeric entities (&#123; / &#x1F600;), bounded and safe.
        StringBuilder sb = new StringBuilder(out.length());
        int i = 0;
        while (i < out.length()) {
            if (out.startsWith("&#", i)) {
                int semi = out.indexOf(';', i + 2);
                if (semi > i + 2 && semi - i <= 10) {
                    try {
                        String num = out.substring(i + 2, semi);
                        int cp = (num.startsWith("x") || num.startsWith("X"))
                                ? Integer.parseInt(num.substring(1), 16)
                                : Integer.parseInt(num, 10);
                        if (cp >= 32 && cp <= 0x10FFFF && !(cp >= 0xD800 && cp <= 0xDFFF)) {
                            sb.appendCodePoint(cp);
                            i = semi + 1;
                            continue;
                        }
                    } catch (Exception ignored) {}
                }
            }
            sb.append(out.charAt(i));
            i++;
        }
        return sb.toString().replace("&amp;", "&");
    }

    private static String cleanVersion(String s) {
        if (s == null) return "";
        String v = s.trim().replaceAll("[^0-9A-Za-z.\\-+vV]", "");
        return v.length() > 32 ? v.substring(0, 32) : v;
    }

    private static String cleanShort(String s, int max) {
        if (s == null) return "";
        String v = s.trim().replaceAll("[<>\\u0000-\\u001F\\u007F]", "");
        return v.length() > max ? v.substring(0, max) : v;
    }

    private static boolean hasDigit(String s) {
        for (int i = 0; i < s.length(); i++) if (Character.isDigit(s.charAt(i))) return true;
        return false;
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }

    // --------------------------------------------------------------- versions

    /** Compares dotted numeric versions: returns >0 when a is newer than b. */
    public static int compareVersions(String a, String b) {
        String[] pa = (a == null ? "" : a).replaceAll("[^0-9.]", "").split("\\.");
        String[] pb = (b == null ? "" : b).replaceAll("[^0-9.]", "").split("\\.");
        int n = Math.max(pa.length, pb.length);
        for (int i = 0; i < n; i++) {
            int x = i < pa.length && !pa[i].isEmpty() ? parseInt(pa[i]) : 0;
            int y = i < pb.length && !pb[i].isEmpty() ? parseInt(pb[i]) : 0;
            if (x != y) return x > y ? 1 : -1;
        }
        return 0;
    }

    private static int parseInt(String s) {
        try { return Integer.parseInt(s); } catch (Exception e) { return 0; }
    }

    // ------------------------------------------------------------------ files

    public static String sanitizeName(String name) {
        String s = name == null ? "" : name.trim();
        int slash = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'));
        if (slash >= 0) s = s.substring(slash + 1);
        s = s.replaceAll("[^A-Za-z0-9._-]", "_").replaceAll("^\\.+", "");
        if (s.isEmpty() || s.equalsIgnoreCase(".apk")) return "update.apk";
        if (!s.toLowerCase(Locale.US).endsWith(".apk")) s = s + ".apk";
        if (s.length() > 90) s = s.substring(0, 86) + ".apk";
        return s;
    }

    private static boolean isZipMagic(byte[] m) {
        // APK is a ZIP: local file header signature "PK\x03\x04".
        return m != null && m.length >= 4
                && m[0] == 'P' && m[1] == 'K' && m[2] == 3 && m[3] == 4;
    }

    private static boolean hasZipMagic(File f) {
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] m = new byte[4];
            int got = 0;
            while (got < 4) {
                int n = in.read(m, got, 4 - got);
                if (n <= 0) break;
                got += n;
            }
            return got == 4 && isZipMagic(m);
        } catch (Exception e) {
            return false;
        }
    }

    private static void deleteQuietly(File f) {
        try { if (f != null && f.exists()) f.delete(); } catch (Exception ignored) {}
    }

    /** Returns a normalized "sha256:..." digest, or "" when absent/malformed. */
    private static String cleanDigest(String digest) {
        if (digest == null) return "";
        String d = digest.trim().toLowerCase(Locale.US);
        if (d.startsWith("sha256:") && isHex64(d.substring(7))) return d;
        if (isHex64(d)) return "sha256:" + d;
        return "";
    }

    /**
     * @return expected lowercase sha256 hex, or null when no usable digest was
     *         provided (absent or a different algorithm we cannot verify).
     * @throws Fail when a sha256 digest was provided but is malformed.
     */
    private static String parseSha256(String digest) throws Fail {
        if (digest == null || digest.trim().isEmpty()) return null;
        String d = digest.trim().toLowerCase(Locale.US);
        if (d.startsWith("sha256:")) {
            String hexPart = d.substring(7);
            if (!isHex64(hexPart)) {
                throw new Fail("digest_mismatch",
                        "A assinatura da atualização é inválida. Verifique as atualizações de novo.", false);
            }
            return hexPart;
        }
        if (isHex64(d)) return d;
        return null;
    }

    private static boolean isHex64(String s) {
        if (s == null || s.length() != 64) return false;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (!((ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f'))) return false;
        }
        return true;
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format(Locale.US, "%02x", x));
        return sb.toString();
    }
}
