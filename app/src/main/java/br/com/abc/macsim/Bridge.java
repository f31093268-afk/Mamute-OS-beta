package br.com.abc.macsim;

import android.app.ActivityManager;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.Manifest;
import android.os.Handler;
import android.os.Looper;
import android.os.BatteryManager;
import android.provider.OpenableColumns;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.os.Bundle;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.Locale;

/**
 * Everything the simulated macOS UI can ask from the phone. Exposed to the
 * WebView as window.Native. There is no analytics, no account and no remote
 * storage: files stay in the app's private sandbox, preferences stay in
 * SharedPreferences, and the app itself only contacts GitHub for the update
 * check/download. Speech input is opt-in and delegated to Android's own
 * recognition service, which may process audio remotely depending on device.
 */
public class Bridge {
    private final MainActivity act;
    private final WebView web;
    private final SharedPreferences prefs;
    private volatile boolean interceptBack = false;
    private SpeechRecognizer recognizer;
    private String voiceSession;
    private boolean voicePermissionPending = false;
    private static final int REQUEST_RECORD_AUDIO = 7041;
    private static final int REQUEST_IMPORT = 7042;
    private String importDest;
    private String importKind;

    Bridge(MainActivity act, WebView web) {
        INSTANCE = this;
        this.act = act;
        this.web = web;
        this.prefs = act.getSharedPreferences("macsim", Context.MODE_PRIVATE);
    }

    // ---------------------------------------------------------------- events

    private void emit(JSONObject o) {
        final String js = "window.__nativeEvent && window.__nativeEvent(" + JSONObject.quote(o.toString()) + ");";
        act.runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(js, null);
        });
    }


    // ---------------------------------------------------------------- speech input

    @JavascriptInterface
    public void voiceStart(String session) {
        if (session == null || session.isEmpty()) return;
        act.runOnUiThread(() -> {
            stopVoice(false);
            voiceSession = session;
            if (!SpeechRecognizer.isRecognitionAvailable(act)) { voiceEvent("unavailable", null); return; }
            if (Build.VERSION.SDK_INT >= 23 && act.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                voicePermissionPending = true;
                act.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQUEST_RECORD_AUDIO);
                return;
            }
            startRecognizer();
        });
    }

    private void startRecognizer() {
        if (voiceSession == null || act.isFinishing()) return;
        if (!SpeechRecognizer.isRecognitionAvailable(act)) { voiceEvent("unavailable", null); return; }
        try {
            recognizer = SpeechRecognizer.createSpeechRecognizer(act);
            recognizer.setRecognitionListener(new RecognitionListener() {
                public void onReadyForSpeech(Bundle params) { voiceEvent("listening", null); }
                public void onBeginningOfSpeech() {} public void onRmsChanged(float rms) {} public void onBufferReceived(byte[] b) {}
                public void onEndOfSpeech() {}
                public void onError(int error) { voiceEvent(error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "denied" : "error", null); stopVoice(false); }
                public void onResults(Bundle results) {
                    java.util.ArrayList<String> values = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    voiceEvent(values != null && !values.isEmpty() ? "result" : "empty", values != null && !values.isEmpty() ? values.get(0) : null); stopVoice(false);
                }
                public void onPartialResults(Bundle results) {} public void onEvent(int type, Bundle params) {}
            });
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
            i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
            recognizer.startListening(i);
        } catch (Exception e) { voiceEvent("unavailable", null); stopVoice(false); }
    }

    private void voiceEvent(String status, String text) {
        if (voiceSession == null) return;
        JSONObject o = new JSONObject();
        try { o.put("event", "voice"); o.put("session", voiceSession); o.put("status", status); if (text != null) o.put("text", text); } catch (Exception ignored) {}
        emit(o);
    }

    @JavascriptInterface
    public void voiceStop(String session) { act.runOnUiThread(() -> { if (session == null || session.equals(voiceSession)) stopVoice(true); }); }

    void onAudioPermissionResult(int requestCode, int[] grantResults) {
        if (requestCode != REQUEST_RECORD_AUDIO || !voicePermissionPending) return;
        voicePermissionPending = false;
        if (voiceSession == null) return;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) startRecognizer();
        else { voiceEvent("denied", null); stopVoice(false); }
    }

    private void stopVoice(boolean notify) {
        if (notify && voiceSession != null) voiceEvent("stopped", null);
        voicePermissionPending = false;
        if (recognizer != null) { try { recognizer.cancel(); recognizer.destroy(); } catch (Exception ignored) {} recognizer = null; }
        voiceSession = null;
    }

    void pauseVoice() { if (!voicePermissionPending && voiceSession != null) stopVoice(true); }

    void disposeVoice() { stopVoice(false); }

    // ---------------------------------------------------------------- prefs

    @JavascriptInterface
    public String prefGet(String key, String def) {
        try { return prefs.getString(key, def); } catch (Exception e) { return def; }
    }

    @JavascriptInterface
    public void prefSet(String key, String value) {
        prefs.edit().putString(key, value).apply();
    }

    @JavascriptInterface
    public void prefClear() {
        prefs.edit().clear().apply();
    }

    // ---------------------------------------------------------------- filesystem

    @JavascriptInterface public String fsList(String path) { return Fs.list(act, path); }
    @JavascriptInterface public String fsStat(String path) { return Fs.stat(act, path); }
    @JavascriptInterface public String fsRead(String path) { return Fs.read(act, path); }
    @JavascriptInterface public String fsWrite(String path, String content) { return Fs.write(act, path, content); }
    @JavascriptInterface public String fsReadB64(String path, int maxBytes) { return Fs.readB64(act, path, maxBytes); }
    @JavascriptInterface public String fsWriteB64(String path, String b64) { return Fs.writeB64(act, path, b64); }
    @JavascriptInterface public String fsMkdir(String path) { return Fs.mkdir(act, path); }
    @JavascriptInterface public String fsDelete(String path) { return Fs.delete(act, path); }
    @JavascriptInterface public String fsMove(String from, String to) { return Fs.move(act, from, to); }
    @JavascriptInterface public String fsCopy(String from, String to) { return Fs.copy(act, from, to); }
    @JavascriptInterface public String fsUsage(String path) { return Fs.usage(act, path); }

    // ---------------------------------------------------------------- device / app info

    @JavascriptInterface
    public String deviceInfo() {
        JSONObject o = new JSONObject();
        try {
            ActivityManager am = (ActivityManager) act.getSystemService(Context.ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            if (am != null) am.getMemoryInfo(mi);
            DisplayMetrics dm = act.getResources().getDisplayMetrics();
            String maker = Build.MANUFACTURER == null ? "" : Build.MANUFACTURER;
            if (!maker.isEmpty()) maker = Character.toUpperCase(maker.charAt(0)) + maker.substring(1);
            o.put("model", (maker + " " + Build.MODEL).trim());
            o.put("manufacturer", maker);
            o.put("brand", Build.BRAND == null ? "" : Build.BRAND);
            o.put("device", Build.DEVICE == null ? "" : Build.DEVICE);
            o.put("product", Build.PRODUCT == null ? "" : Build.PRODUCT);
            o.put("hardware", Build.HARDWARE == null ? "" : Build.HARDWARE);
            o.put("board", Build.BOARD == null ? "" : Build.BOARD);
            o.put("android", Build.VERSION.RELEASE);
            o.put("sdk", Build.VERSION.SDK_INT);
            o.put("patch", Build.VERSION.SDK_INT >= 23 && Build.VERSION.SECURITY_PATCH != null ? Build.VERSION.SECURITY_PATCH : "");
            o.put("kernel", System.getProperty("os.version") == null ? "" : System.getProperty("os.version"));
            o.put("uptime", android.os.SystemClock.elapsedRealtime());
            o.put("locale", Locale.getDefault().toString());
            o.put("ramTotal", mi.totalMem);
            o.put("ramAvail", mi.availMem);
            o.put("cores", Runtime.getRuntime().availableProcessors());
            o.put("abi", Build.SUPPORTED_ABIS != null && Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "");
            if (Build.SUPPORTED_ABIS != null) {
                JSONArray abis = new JSONArray();
                for (String a : Build.SUPPORTED_ABIS) abis.put(a);
                o.put("abis", abis);
            }
            o.put("screenW", dm.widthPixels);
            o.put("screenH", dm.heightPixels);
            o.put("density", dm.density);
            o.put("densityDpi", dm.densityDpi);
            try { o.put("webview", WebSettings.getDefaultUserAgent(act)); } catch (Exception ignored) {}
            try {
                Intent batt = act.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                if (batt != null) {
                    int level = batt.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                    int scale = batt.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
                    int status = batt.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                    o.put("batteryLevel", (level >= 0 && scale > 0) ? (int) Math.round(level * 100.0 / scale) : -1);
                    o.put("batteryCharging", status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL);
                    o.put("batteryTemp", batt.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0);
                }
            } catch (Exception ignored) {}
            JSONObject st = Fs.storage(act);
            o.put("deviceTotal", st.optLong("deviceTotal", 0));
            o.put("deviceFree", st.optLong("deviceFree", 0));
            o.put("appData", st.optLong("appData", 0));
            o.put("sandbox", st.optLong("sandbox", 0));
            o.put("mamutePath", st.optString("mamutePath", ""));
            o.put("mamuteSize", st.optLong("mamuteSize", 0));
            o.put("external", st.optBoolean("external", false));
        } catch (Exception ignored) {}
        return o.toString();
    }

    @JavascriptInterface
    public String appInfo() {
        JSONObject o = new JSONObject();
        try {
            PackageInfo pi = act.getPackageManager().getPackageInfo(act.getPackageName(), 0);
            o.put("versionName", BuildConfig.VERSION_NAME);
            o.put("versionCode", BuildConfig.VERSION_CODE);
            o.put("package", act.getPackageName());
            o.put("installed", pi.lastUpdateTime);
            o.put("repo", BuildConfig.GITHUB_REPO);
            o.put("canInstall", Updater.canInstall(act));
        } catch (Exception e) {
            try {
                o.put("versionName", BuildConfig.VERSION_NAME);
                o.put("versionCode", BuildConfig.VERSION_CODE);
                o.put("repo", BuildConfig.GITHUB_REPO);
            } catch (Exception ignored) {}
        }
        return o.toString();
    }

    @JavascriptInterface
    public boolean canInstallPackages() {
        return Updater.canInstall(act);
    }

    // ---------------------------------------------------------------- updater

    @JavascriptInterface
    public void updateCheck() {
        new Thread(() -> emit(Updater.check()), "update-check").start();
    }

    @JavascriptInterface
    public void updateDownload(final String url, final String name, final String digest) {
        new Thread(() -> Updater.download(act, url, name, digest, this::emit), "update-download").start();
    }

    @JavascriptInterface
    public void updateInstall(final String name) {
        act.runOnUiThread(() -> emit(Updater.install(act, name)));
    }

    @JavascriptInterface
    public void openInstallSettings() {
        act.runOnUiThread(() -> {
            try {
                Intent i = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                act.startActivity(i);
            } catch (Exception ignored) {}
        });
    }

    @JavascriptInterface
    public void openUrl(String url) {
        try {
            if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) return;
            // Chrome e Firefox têm prioridade; depois qualquer navegador instalado.
            String[] order = {"com.android.chrome", "org.mozilla.firefox", "org.mozilla.firefox_beta", "org.mozilla.fenix", "com.brave.browser", "com.microsoft.emmx", "com.opera.browser"};
            for (String pkg : order) {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    i.setPackage(pkg);
                    act.startActivity(i);
                    return;
                } catch (Exception ignored) {}
            }
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            act.startActivity(i);
        } catch (Exception ignored) {}
    }

    /** Name of the browser that openUrl() will use first (Chrome, then Firefox, then any). */
    @JavascriptInterface
    public String defaultBrowser() {
        String[] order = {"com.android.chrome", "org.mozilla.firefox", "org.mozilla.firefox_beta", "org.mozilla.fenix"};
        PackageManager pm = act.getPackageManager();
        for (String pkg : order) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"));
                i.setPackage(pkg);
                if (i.resolveActivity(pm) != null) {
                    if (pkg.equals("com.android.chrome")) return "Chrome";
                    if (pkg.startsWith("org.mozilla")) return "Firefox";
                    return pkg;
                }
            } catch (Exception ignored) {}
        }
        return "Navegador do Android";
    }

    /** Opens the Play Store page of a real Android app (or the web page if the store is absent). */
    @JavascriptInterface
    public void openPlayStore(String pkg) {
        if (pkg == null || pkg.isEmpty()) return;
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            i.setPackage("com.android.vending");
            act.startActivity(i);
            return;
        } catch (Exception ignored) {}
        openUrl("https://play.google.com/store/apps/details?id=" + pkg);
    }

    /** A file:// URI for a path inside Mamute OS (used by Fotos and Cinema). */
    @JavascriptInterface
    public String fsUri(String path) {
        try {
            File f = Fs.resolve(act, path);
            if (f == null || !f.exists()) return "";
            return Uri.fromFile(f).toString();
        } catch (Exception e) { return ""; }
    }

    // ---------------------------------------------------------------- import into Mamute OS

    @JavascriptInterface
    public void importFile(final String mime, final String destDir, final String kind) {
        act.runOnUiThread(() -> {
            try {
                importDest = destDir;
                importKind = kind;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType(mime == null || mime.isEmpty() ? "*/*" : mime);
                pick.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                act.startActivityForResult(Intent.createChooser(pick, "Escolher arquivo"), REQUEST_IMPORT);
            } catch (Exception e) {
                emitImport(false, null, null, 0, "Não foi possível abrir o seletor de arquivos.");
            }
        });
    }

    void onImportResult(int requestCode, int resultCode, Intent data) {
        if (requestCode != REQUEST_IMPORT) return;
        if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null) {
            emitImport(false, null, null, 0, "cancelado");
            return;
        }
        final Uri uri = data.getData();
        final String dest = importDest;
        final String kind = importKind;
        new Thread(() -> copyIntoMamute(uri, dest, kind), "import-file").start();
    }

    private void copyIntoMamute(Uri uri, String destDir, String kind) {
        try {
            String name = null;
            ContentResolver cr = act.getContentResolver();
            try (Cursor c = cr.query(uri, null, null, null, null)) {
                if (c != null && c.moveToFirst()) {
                    int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (idx >= 0) name = c.getString(idx);
                }
            }
            if (name == null || name.trim().isEmpty()) name = uri.getLastPathSegment();
            name = (name == null ? "arquivo" : name).replace('/', '_').replace('\\', '_').replace("\u0000", "");
            File dir = Fs.resolve(act, destDir == null ? "/" : destDir);
            if (dir == null) throw new Exception("Pasta inválida");
            if (!dir.exists()) dir.mkdirs();
            File out = new File(dir, name);
            if (out.exists()) {
                int dot = name.lastIndexOf('.');
                String base = dot > 0 ? name.substring(0, dot) : name;
                String ext = dot > 0 ? name.substring(dot) : "";
                for (int i = 2; i < 999 && out.exists(); i++) out = new File(dir, base + " " + i + ext);
            }
            long size = 0;
            try (InputStream in = cr.openInputStream(uri); FileOutputStream fos = new FileOutputStream(out)) {
                if (in == null) throw new Exception("Não foi possível ler o arquivo");
                byte[] buf = new byte[32768];
                int n;
                while ((n = in.read(buf)) > 0) { fos.write(buf, 0, n); size += n; }
            }
            String virtual = (destDir == null ? "" : destDir.replaceAll("/+$", "")) + "/" + out.getName();
            emitImport(true, out.getName(), virtual, size, null);
        } catch (Exception e) {
            emitImport(false, null, null, 0, e.getMessage() == null ? "Falha ao copiar" : e.getMessage());
        }
    }

    private void emitImport(boolean ok, String name, String path, long size, String error) {
        JSONObject o = new JSONObject();
        try {
            o.put("event", "import");
            o.put("ok", ok);
            if (name != null) o.put("name", name);
            if (path != null) o.put("path", path);
            o.put("size", size);
            if (importKind != null && !importKind.isEmpty()) o.put("kind", importKind);
            if (error != null) o.put("error", error);
        } catch (Exception ignored) {}
        emit(o);
    }

    // ---------------------------------------------------------------- AI (Freefall) HTTP + screen

    @JavascriptInterface
    public void aiRequest(final String id, final String url, final String headersJson, final String body) {
        new Thread(() -> {
            JSONObject out = new JSONObject();
            try {
                URL u = new URL(url);
                String proto = u.getProtocol();
                String host = u.getHost() == null ? "" : u.getHost();
                boolean local = host.equals("127.0.0.1") || host.equals("localhost") || host.equals("10.0.2.2");
                if (!"https".equals(proto) && !("http".equals(proto) && local)) throw new Exception("Endereço de API não permitido");
                HttpURLConnection c = (HttpURLConnection) u.openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(75000);
                c.setRequestMethod("POST");
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                if (headersJson != null && !headersJson.isEmpty()) {
                    JSONObject h = new JSONObject(headersJson);
                    Iterator<String> it = h.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        if (k.equalsIgnoreCase("Content-Type")) continue;
                        c.setRequestProperty(k, h.optString(k));
                    }
                }
                byte[] b = body == null ? new byte[0] : body.getBytes(StandardCharsets.UTF_8);
                c.setFixedLengthStreamingMode(b.length);
                try (OutputStream os = c.getOutputStream()) { os.write(b); }
                int code = c.getResponseCode();
                InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                if (is != null) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
                    is.close();
                }
                String text = new String(bos.toByteArray(), StandardCharsets.UTF_8);
                out.put("ok", code >= 200 && code < 300);
                out.put("status", code);
                out.put("body", text.length() > 600000 ? text.substring(0, 600000) : text);
            } catch (Exception e) {
                try {
                    out.put("ok", false);
                    out.put("error", e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
                } catch (Exception ignored) {}
            }
            try { out.put("event", "ai"); out.put("id", id); } catch (Exception ignored) {}
            emit(out);
        }, "ai-request").start();
    }

    @JavascriptInterface
    public void captureScreen(final String id) {
        act.runOnUiThread(() -> {
            JSONObject o = new JSONObject();
            try {
                if (web == null) throw new Exception("Tela indisponível");
                int w = web.getWidth(), h = web.getHeight();
                if (w <= 0 || h <= 0) throw new Exception("Tela vazia");
                float scale = Math.min(1f, 960f / Math.max(w, h));
                int bw = Math.max(1, Math.round(w * scale)), bh = Math.max(1, Math.round(h * scale));
                Bitmap bmp = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888);
                Canvas canvas = new Canvas(bmp);
                canvas.scale(scale, scale);
                web.draw(canvas);
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.JPEG, 55, bos);
                bmp.recycle();
                o.put("ok", true);
                o.put("mime", "image/jpeg");
                o.put("data", Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP));
            } catch (Exception e) {
                try {
                    o.put("ok", false);
                    o.put("error", e.getMessage() == null ? "Falha ao capturar" : e.getMessage());
                } catch (Exception ignored) {}
            }
            try { o.put("event", "capture"); o.put("id", id); } catch (Exception ignored) {}
            emit(o);
        });
    }

    // ---------------------------------------------------------------- navigation

    @JavascriptInterface
    public void setBackIntercept(boolean on) {
        interceptBack = on;
    }

    boolean isBackIntercepted() {
        return interceptBack;
    }

    @JavascriptInterface
    public void backHandled() {
        // Called by the web UI right before it consumes a back press; nothing to do.
    }

    // ---------------------------------------------------------------- notificações do Android (1.4.0)
    private static Bridge INSTANCE = null;

    public static void onAndroidNotification(JSONObject n) {
        Bridge b = INSTANCE;
        if (b == null || n == null) return;
        try {
            JSONObject e = new JSONObject();
            e.put("event", "androidNotif");
            e.put("notif", n);
            b.emit(e);
        } catch (Exception x) { }
    }

    @JavascriptInterface
    public String androidNotifs() {
        try {
            JSONObject o = new JSONObject();
            o.put("ok", true);
            o.put("enabled", MamuteNotifyService.enabled(act));
            o.put("list", new JSONArray(MamuteNotifyService.listJson()));
            return o.toString();
        } catch (Exception e) { return "{\"ok\":false,\"enabled\":false,\"list\":[]}"; }
    }

    @JavascriptInterface
    public void androidNotifsClear() { MamuteNotifyService.clear(); }

    /** Abre a tela do Android "Acesso às notificações" para o usuário ligar o Mamute OS. */
    @JavascriptInterface
    public void openNotifAccess() {
        try { act.startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")); }
        catch (Exception e) {
            try { act.startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS)); } catch (Exception e2) { }
        }
    }

    // ---------------------------------------------------------------- Security Mamute (1.4.0)
    private static final int REQUEST_VPN = 7043;
    private String pendingVpnPkgs = null;

    /** Apps instalados de verdade, com as permissões sensíveis que cada um declara. */
    @JavascriptInterface
    public String securityApps() {
        try {
            android.content.pm.PackageManager pm = act.getPackageManager();
            java.util.List<android.content.pm.ApplicationInfo> apps = pm.getInstalledApplications(0);
            JSONArray arr = new JSONArray();
            for (android.content.pm.ApplicationInfo ai : apps) {
                JSONObject o = new JSONObject();
                o.put("pkg", ai.packageName);
                o.put("label", String.valueOf(pm.getApplicationLabel(ai)));
                o.put("system", (ai.flags & android.content.pm.ApplicationInfo.FLAG_SYSTEM) != 0);
                JSONArray perms = new JSONArray();
                try {
                    android.content.pm.PackageInfo pi = pm.getPackageInfo(ai.packageName, android.content.pm.PackageManager.GET_PERMISSIONS);
                    if (pi.requestedPermissions != null) {
                        for (String p : pi.requestedPermissions) {
                            String sn = p.replace("android.permission.", "");
                            if (sn.equals("INTERNET") || sn.equals("RECORD_AUDIO") || sn.equals("CAMERA") || sn.equals("READ_CONTACTS")
                                    || sn.equals("WRITE_CONTACTS") || sn.equals("READ_SMS") || sn.equals("RECEIVE_SMS") || sn.equals("READ_CALL_LOG")
                                    || sn.equals("READ_PHONE_STATE") || sn.equals("BODY_SENSORS") || sn.equals("POST_NOTIFICATIONS")
                                    || sn.equals("ACCESS_FINE_LOCATION") || sn.equals("ACCESS_COARSE_LOCATION") || sn.equals("ACCESS_BACKGROUND_LOCATION")
                                    || sn.equals("READ_EXTERNAL_STORAGE") || sn.equals("WRITE_EXTERNAL_STORAGE") || sn.equals("READ_MEDIA_IMAGES")
                                    || sn.equals("READ_MEDIA_VIDEO") || sn.equals("READ_MEDIA_AUDIO")) perms.put(sn);
                        }
                    }
                } catch (Exception e) { /* app sem permissões legíveis */ }
                o.put("perms", perms);
                arr.put(o);
            }
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("apps", arr);
            return out.toString();
        } catch (Exception e) {
            return "{\"ok\":false,\"error\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
        }
    }

    private void emitFirewall(String state) {
        JSONObject o = new JSONObject();
        try {
            o.put("event", "firewall");
            o.put("state", state);
            o.put("running", FirewallService.running);
            o.put("blocked", new JSONArray(new java.util.ArrayList<String>(FirewallService.blocked)));
        } catch (Exception e) {}
        emit(o);
    }

    /** Liga o firewall: pede o consentimento de VPN do Android e sobe o FirewallService. */
    @JavascriptInterface
    public void firewallStart(final String pkgsCsv) {
        pendingVpnPkgs = pkgsCsv == null ? "" : pkgsCsv;
        act.runOnUiThread(() -> {
            try {
                Intent prep = android.net.VpnService.prepare(act);
                if (prep != null) act.startActivityForResult(prep, REQUEST_VPN);
                else onVpnResult(REQUEST_VPN, android.app.Activity.RESULT_OK);
            } catch (Exception e) { emitFirewall("error"); }
        });
    }

    public void onVpnResult(int requestCode, int resultCode) {
        if (requestCode != REQUEST_VPN) return;
        if (resultCode == android.app.Activity.RESULT_OK && pendingVpnPkgs != null) {
            try {
                Intent svc = new Intent(act, FirewallService.class);
                svc.setAction(FirewallService.ACTION_START);
                svc.putExtra(FirewallService.EXTRA_PACKAGES, pendingVpnPkgs);
                act.startService(svc);
                emitFirewall("on");
            } catch (Exception e) { emitFirewall("error"); }
        } else emitFirewall("off");
        pendingVpnPkgs = null;
    }

    @JavascriptInterface
    public void firewallStop() {
        try {
            Intent svc = new Intent(act, FirewallService.class);
            svc.setAction(FirewallService.ACTION_STOP);
            act.startService(svc);
        } catch (Exception e) {}
        FirewallService.running = false;
        FirewallService.blocked.clear();
        emitFirewall("off");
    }

    @JavascriptInterface
    public String firewallStatus() {
        try {
            JSONObject o = new JSONObject();
            o.put("running", FirewallService.running);
            o.put("blocked", new JSONArray(new java.util.ArrayList<String>(FirewallService.blocked)));
            return o.toString();
        } catch (Exception e) { return "{\"running\":false,\"blocked\":[]}"; }
    }

    // ---------------------------------------------------------------- orientação (1.4.0)
    // Paisagem é o padrão (sensorLandscape no manifesto). "Permitir retrato" nos Ajustes
    // solta a tela para o sensor (FULL_SENSOR), então o aparelho gira sozinho e o WebView
    // continua com o mesmo estado (configChanges inclui orientation/screenSize).
    @JavascriptInterface
    public void setOrientation(final String mode) {
        act.runOnUiThread(() -> {
            try {
                int want = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
                if ("sensor".equals(mode)) want = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR;
                else if ("portrait".equals(mode)) want = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
                if (act.getRequestedOrientation() != want) act.setRequestedOrientation(want);
            } catch (Exception e) { /* mantém a orientação atual */ }
        });
    }
}
