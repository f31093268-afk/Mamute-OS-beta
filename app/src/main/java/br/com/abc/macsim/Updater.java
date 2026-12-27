package br.com.abc.macsim;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * Real auto-update: asks the GitHub API for the latest release of the public
 * repository, compares it with the installed version, downloads the APK asset
 * into the app cache, verifies its SHA-256 (when GitHub reports a digest) and
 * opens Android's package installer for it.
 */
public final class Updater {
    public static final String API_LATEST = "https://api.github.com/repos/" + BuildConfig.GITHUB_REPO + "/releases/latest";
    private static final String UA = "Mamute/" + BuildConfig.VERSION_NAME;

    public interface Listener {
        void onEvent(JSONObject event);
    }

    private Updater() {}

    public static File updatesDir(Context ctx) {
        File d = new File(ctx.getCacheDir(), "updates");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    public static JSONObject check() {
        JSONObject out = new JSONObject();
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(API_LATEST).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setRequestProperty("Accept", "application/vnd.github+json");
            c.setRequestProperty("User-Agent", UA);
            c.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
            int code = c.getResponseCode();
            if (code != 200) {
                out.put("event", "check");
                out.put("ok", false);
                out.put("http", code);
                out.put("error", code == 404 ? "Nenhuma versão publicada ainda." : "O GitHub respondeu HTTP " + code + ".");
                return out;
            }
            String body = readText(c.getInputStream());
            JSONObject rel = new JSONObject(body);
            String tag = rel.optString("tag_name", "");
            String version = tag.startsWith("v") || tag.startsWith("V") ? tag.substring(1) : tag;
            String notes = rel.optString("body", "");
            String htmlUrl = rel.optString("html_url", "");
            String publishedAt = rel.optString("published_at", "");
            JSONArray assets = rel.optJSONArray("assets");
            JSONObject apk = null;
            if (assets != null) {
                for (int i = 0; i < assets.length(); i++) {
                    JSONObject a = assets.getJSONObject(i);
                    String name = a.optString("name", "");
                    if (name.toLowerCase().endsWith(".apk")) {
                        // prefere o APK com a marca nova (Mamute-*.apk); qualquer outro .apk serve de reserva
                        if (apk == null || name.startsWith("Mamute-") || name.startsWith("ABC-")) apk = a;
                    }
                }
            }
            out.put("event", "check");
            out.put("ok", true);
            out.put("latestVersion", version);
            out.put("latestTag", tag);
            out.put("notes", notes);
            out.put("publishedAt", publishedAt);
            out.put("htmlUrl", htmlUrl);
            out.put("currentVersion", BuildConfig.VERSION_NAME);
            out.put("hasUpdate", compareVersions(version, BuildConfig.VERSION_NAME) > 0);
            if (apk != null) {
                out.put("apkUrl", apk.optString("browser_download_url", ""));
                out.put("apkName", apk.optString("name", "update.apk"));
                out.put("apkSize", apk.optLong("size", 0));
                out.put("digest", apk.optString("digest", ""));
            }
        } catch (Exception e) {
            try {
                out.put("event", "check");
                out.put("ok", false);
                out.put("error", friendly(e));
            } catch (Exception ignored) {}
        } finally {
            if (c != null) c.disconnect();
        }
        return out;
    }

    private static String friendly(Exception e) {
        String m = e.getMessage();
        if (e instanceof java.net.UnknownHostException) return "Sem conexão com a internet.";
        if (e instanceof java.net.SocketTimeoutException) return "O GitHub demorou para responder. Tente novamente.";
        return "Falha ao verificar: " + (m == null ? e.getClass().getSimpleName() : m);
    }

    /** Compares dotted numeric versions: returns >0 when a is newer than b. */
    public static int compareVersions(String a, String b) {
        String[] pa = a.replaceAll("[^0-9.]", "").split("\\.");
        String[] pb = b.replaceAll("[^0-9.]", "").split("\\.");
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

    public static void download(Context ctx, String url, String name, String digest, Listener l) {
        JSONObject ev = new JSONObject();
        HttpURLConnection c = null;
        File tmp = null;
        try {
            File dir = updatesDir(ctx);
            String safe = sanitizeName(name);
            File out = new File(dir, safe);
            tmp = new File(dir, safe + ".part");
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(true);
            c.setConnectTimeout(20000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", UA);
            c.setRequestProperty("Accept", "application/octet-stream");
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code);
            long total = c.getContentLengthLong();
            if (total <= 0) total = 0;
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            try (InputStream in = c.getInputStream(); FileOutputStream fos = new FileOutputStream(tmp)) {
                byte[] buf = new byte[32768];
                long done = 0, lastEmit = 0;
                int n;
                while ((n = in.read(buf)) > 0) {
                    fos.write(buf, 0, n);
                    md.update(buf, 0, n);
                    done += n;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit > 120) {
                        lastEmit = now;
                        JSONObject p = new JSONObject();
                        p.put("event", "progress");
                        p.put("downloaded", done);
                        p.put("total", total);
                        l.onEvent(p);
                    }
                }
                JSONObject p = new JSONObject();
                p.put("event", "progress");
                p.put("downloaded", done);
                p.put("total", total > 0 ? total : done);
                l.onEvent(p);
            }
            String actual = hex(md.digest());
            if (digest != null && digest.startsWith("sha256:")) {
                String expected = digest.substring(7).trim().toLowerCase();
                if (!expected.isEmpty() && !expected.equals(actual)) {
                    //noinspection ResultOfMethodCallIgnored
                    tmp.delete();
                    throw new IOException("O arquivo baixado não confere com a assinatura do GitHub.");
                }
            }
            if (out.exists()) out.delete();
            if (!tmp.renameTo(out)) throw new IOException("Não foi possível salvar o APK");
            ev.put("event", "downloaded");
            ev.put("ok", true);
            ev.put("name", safe);
            ev.put("size", out.length());
            ev.put("sha256", actual);
            l.onEvent(ev);
        } catch (Exception e) {
            try {
                if (tmp != null && tmp.exists()) tmp.delete();
                ev.put("event", "downloaded");
                ev.put("ok", false);
                ev.put("error", e instanceof java.net.UnknownHostException ? "Sem conexão com a internet." : ("Falha no download: " + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage())));
                l.onEvent(ev);
            } catch (Exception ignored) {}
        } finally {
            if (c != null) c.disconnect();
        }
    }

    public static String sanitizeName(String name) {
        if (name == null) return "update.apk";
        String s = name.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!s.toLowerCase().endsWith(".apk")) s = s + ".apk";
        return s;
    }

    public static boolean canInstall(Context ctx) {
        if (Build.VERSION.SDK_INT >= 26) return ctx.getPackageManager().canRequestPackageInstalls();
        return true;
    }

    /** Launches the system installer for a downloaded APK. Returns an event object describing what happened. */
    public static JSONObject install(Context ctx, String name) {
        JSONObject ev = new JSONObject();
        try {
            File apk = new File(updatesDir(ctx), sanitizeName(name));
            if (!apk.exists()) {
                ev.put("event", "install");
                ev.put("ok", false);
                ev.put("error", "O APK ainda não foi baixado.");
                return ev;
            }
            if (!canInstall(ctx)) {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
                ev.put("event", "install");
                ev.put("ok", false);
                ev.put("needPermission", true);
                ev.put("error", "Permita \"Instalar apps desconhecidos\" para o ABC e toque em Instalar novamente.");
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
                ev.put("error", "Não foi possível abrir o instalador: " + e.getMessage());
            } catch (Exception ignored) {}
            return ev;
        }
    }

    private static String readText(InputStream in) throws IOException {
        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
        return new String(bos.toByteArray(), java.nio.charset.StandardCharsets.UTF_8);
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
