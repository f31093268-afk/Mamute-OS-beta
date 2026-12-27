package br.com.abc.macsim;

import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.Manifest;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.os.Bundle;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.util.DisplayMetrics;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.json.JSONObject;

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

    Bridge(MainActivity act, WebView web) {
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
            o.put("android", Build.VERSION.RELEASE);
            o.put("sdk", Build.VERSION.SDK_INT);
            o.put("ramTotal", mi.totalMem);
            o.put("ramAvail", mi.availMem);
            o.put("cores", Runtime.getRuntime().availableProcessors());
            o.put("abi", Build.SUPPORTED_ABIS != null && Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "");
            o.put("screenW", dm.widthPixels);
            o.put("screenH", dm.heightPixels);
            o.put("density", dm.density);
            try { o.put("webview", WebSettings.getDefaultUserAgent(act)); } catch (Exception ignored) {}
            JSONObject st = Fs.storage(act);
            o.put("deviceTotal", st.optLong("deviceTotal", 0));
            o.put("deviceFree", st.optLong("deviceFree", 0));
            o.put("appData", st.optLong("appData", 0));
            o.put("sandbox", st.optLong("sandbox", 0));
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
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            act.startActivity(i);
        } catch (Exception ignored) {}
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
}
