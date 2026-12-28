package br.com.abc.macsim;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.URLUtil;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.net.URLEncoder;

/**
 * Navegador Mamute (Android): uma janela do Mamute OS com um WebView de verdade.
 * Abre páginas reais (JavaScript, cookies, formulários, abas de login) dentro do app,
 * sem mandar o usuário para o Chrome ou Firefox. Tem barra com voltar, avançar,
 * recarregar, endereço/pesquisa e fechar. Tudo fica no aparelho; nada é enviado
 * para o Mamute.
 */
public class BrowserActivity extends Activity {
    private static final String HOME = "https://www.google.com/";
    private WebView web;
    private EditText addr;
    private TextView title;
    private ProgressBar bar;
    private TextView backBtn, fwdBtn, reloadBtn, closeBtn, homeBtn, readBtn, rdTitle;
    /* v2.2.0 — Modo leitura: extrai o texto da página e mostra em tela limpa, sem menus nem anúncios */
    private LinearLayout readerWrap;
    private ScrollView readerScroll;
    private TextView readerBody;
    private boolean readerOn = false;
    private int readerSp = 17;
    private static final String READER_JS =
        "(function(){try{var c=document.body.cloneNode(true);" +
        "var bad=c.querySelectorAll('script,style,noscript,nav,header,footer,aside,form,iframe,svg,button,select,input,textarea,video,audio,canvas,figure,menu,[role=\"navigation\"],[role=\"banner\"],[role=\"contentinfo\"],[aria-hidden=\"true\"]');" +
        "for(var i=0;i<bad.length;i++)bad[i].remove();" +
        "var m=c.querySelector('article, main, [role=\"main\"]')||c;" +
        "var t=(m.innerText||m.textContent||'').replace(/\\r/g,'');" +
        "var ls=t.split('\\n').map(function(x){return x.replace(/\\s+/g,' ').trim();}).filter(function(x){return x.length>0;});" +
        "return JSON.stringify({title:(document.title||'').trim(),lines:ls.slice(0,400)});" +
        "}catch(e){return JSON.stringify({error:String(e)});}})()";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        hideSystemBars();

        int pad = dp(6);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#0B0E14"));
        root.setFitsSystemWindows(false);

        // ---------------------------------------------------------------- barra superior
        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setBackgroundColor(Color.parseColor("#11151F"));
        top.setPadding(pad, dp(4), pad, dp(4));
        backBtn = navBtn("‹", "Voltar", v -> { if (web != null && web.canGoBack()) web.goBack(); });
        fwdBtn = navBtn("›", "Avançar", v -> { if (web != null && web.canGoForward()) web.goForward(); });
        reloadBtn = navBtn("⟳", "Recarregar", v -> { if (web != null) web.reload(); });
        top.addView(backBtn);
        top.addView(fwdBtn);
        top.addView(reloadBtn);

        addr = new EditText(this);
        addr.setSingleLine(true);
        addr.setImeOptions(EditorInfo.IME_ACTION_GO);
        addr.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        addr.setHint("Pesquise ou digite um endereço");
        addr.setHintTextColor(Color.parseColor("#7A8496"));
        addr.setTextColor(Color.parseColor("#EAF0FF"));
        addr.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        addr.setSelectAllOnFocus(false);
        addr.setBackgroundColor(Color.parseColor("#1B2130"));
        addr.setPadding(dp(10), dp(5), dp(10), dp(5));
        LinearLayout.LayoutParams ap = new LinearLayout.LayoutParams(0, dp(32), 1f);
        ap.setMargins(dp(4), 0, dp(4), 0);
        addr.setLayoutParams(ap);
        addr.setOnEditorActionListener((v, actionId, ev) -> {
            if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE
                    || (ev != null && ev.getKeyCode() == KeyEvent.KEYCODE_ENTER && ev.getAction() == KeyEvent.ACTION_DOWN)) {
                go(addr.getText().toString());
                return true;
            }
            return false;
        });
        top.addView(addr);

        homeBtn = navBtn("⌂", "Início", v -> { if (web != null) web.loadUrl(HOME); });
        readBtn = navBtn("Aa", "Modo leitura", v -> toggleReader());
        closeBtn = navBtn("✕", "Fechar", v -> finish());
        top.addView(homeBtn);
        top.addView(readBtn);
        top.addView(closeBtn);
        root.addView(top, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(42)));

        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        bar.setProgressTintList(android.content.res.ColorStateList.valueOf(Color.parseColor("#5AA9FF")));
        bar.setBackgroundColor(Color.parseColor("#11151F"));
        root.addView(bar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(2)));

        title = new TextView(this);
        title.setTextColor(Color.parseColor("#9AA6BC"));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        title.setSingleLine(true);
        title.setPadding(dp(10), dp(2), dp(10), dp(2));
        title.setBackgroundColor(Color.parseColor("#0F131C"));
        title.setText("Navegador Mamute");
        root.addView(title, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        // ---------------------------------------------------------------- WebView
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0B0E14"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setLoadsImagesAutomatically(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " MamuteOS/2.2");
        if (Build.VERSION.SDK_INT >= 26) {
            try { s.setSafeBrowsingEnabled(true); } catch (Exception ignored) {}
        }
        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= 21) cm.setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl().toString());
            }
            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url);
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                refreshUi(url);
            }
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                if (readerOn) closeReader();
                if (addr != null && !addr.hasFocus()) addr.setText(url);
                updateNav();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (bar != null) { bar.setProgress(newProgress); bar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE); }
            }
            @Override
            public void onReceivedTitle(WebView view, String t) {
                if (title != null) title.setText((t == null || t.isEmpty() ? "Navegador Mamute" : t) + "  ·  Navegador Mamute");
            }
        });
        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimeType, long contentLength) {
                try {
                    String name = URLUtil.guessFileName(url, contentDisposition, mimeType);
                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    req.setMimeType(mimeType);
                    req.addRequestHeader("User-Agent", userAgent);
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) dm.enqueue(req);
                    Toast.makeText(BrowserActivity.this, "Baixando " + name + " para Downloads", Toast.LENGTH_LONG).show();
                } catch (Exception e) {
                    Toast.makeText(BrowserActivity.this, "Não foi possível baixar este arquivo", Toast.LENGTH_SHORT).show();
                }
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));

        // ---------------------------------------------------------------- modo leitura (v2.2.0)
        readerWrap = new LinearLayout(this);
        readerWrap.setOrientation(LinearLayout.VERTICAL);
        readerWrap.setBackgroundColor(Color.parseColor("#0B0E14"));
        readerWrap.setVisibility(View.GONE);
        LinearLayout rdBar = new LinearLayout(this);
        rdBar.setOrientation(LinearLayout.HORIZONTAL);
        rdBar.setGravity(Gravity.CENTER_VERTICAL);
        rdBar.setBackgroundColor(Color.parseColor("#11151F"));
        rdBar.setPadding(dp(10), dp(3), dp(6), dp(3));
        rdTitle = new TextView(this);
        rdTitle.setTextColor(Color.parseColor("#9AA6BC"));
        rdTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        rdTitle.setSingleLine(true);
        rdTitle.setText("Modo leitura");
        rdBar.addView(rdTitle, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        TextView rdMinus = navBtn("A−", "Diminuir letra", v -> setReaderSize(readerSp - 2));
        TextView rdPlus = navBtn("A+", "Aumentar letra", v -> setReaderSize(readerSp + 2));
        rdBar.addView(rdMinus);
        rdBar.addView(rdPlus);
        readerWrap.addView(rdBar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        readerScroll = new ScrollView(this);
        readerScroll.setBackgroundColor(Color.parseColor("#0B0E14"));
        readerBody = new TextView(this);
        readerBody.setTextColor(Color.parseColor("#EAF0FF"));
        readerBody.setTextSize(TypedValue.COMPLEX_UNIT_SP, readerSp);
        readerBody.setLineSpacing(dp(4), 1f);
        readerBody.setPadding(dp(22), dp(14), dp(22), dp(28));
        readerBody.setTextIsSelectable(true);
        readerScroll.addView(readerBody, new FrameLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        readerWrap.addView(readerScroll, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(readerWrap, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(root);

        String url = null;
        try { url = getIntent().getStringExtra("url"); } catch (Exception ignored) {}
        if (url == null || url.isEmpty()) url = HOME;
        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
            refreshUi(web.getUrl());
        } else {
            web.loadUrl(url);
        }
    }

    private boolean handleUrl(String url) {
        if (url == null) return true;
        if (url.startsWith("http://") || url.startsWith("https://")) return false; // fica dentro do WebView
        if (url.startsWith("mamute://")) { go(url.substring(9)); return true; }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception ignored) {}
        return true;
    }

    private void go(String raw) {
        String q = raw == null ? "" : raw.trim();
        if (q.isEmpty()) return;
        String url;
        if (q.startsWith("http://") || q.startsWith("https://")) url = q;
        else if (q.matches("[\\w-]+(\\.[\\w-]+)+.*")) url = "https://" + q;
        else {
            try { url = "https://www.google.com/search?q=" + URLEncoder.encode(q, "UTF-8"); }
            catch (Exception e) { url = "https://www.google.com/search?q=" + q; }
        }
        try { ((InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(addr.getWindowToken(), 0); } catch (Exception ignored) {}
        addr.clearFocus();
        web.loadUrl(url);
    }

    private void refreshUi(String url) {
        if (addr != null && url != null && !addr.hasFocus()) addr.setText(url);
        updateNav();
    }

    private void updateNav() {
        if (web == null) return;
        if (backBtn != null) backBtn.setAlpha(web.canGoBack() ? 1f : 0.35f);
        if (fwdBtn != null) fwdBtn.setAlpha(web.canGoForward() ? 1f : 0.35f);
    }

    private TextView navBtn(String glyph, String desc, View.OnClickListener click) {
        TextView b = new TextView(this);
        b.setText(glyph);
        b.setContentDescription(desc);
        b.setTextColor(Color.parseColor("#EAF0FF"));
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setGravity(Gravity.CENTER);
        b.setLayoutParams(new LinearLayout.LayoutParams(dp(34), dp(32)));
        b.setBackgroundColor(Color.parseColor("#1B2130"));
        b.setOnClickListener(click);
        return b;
    }

    private void setReaderSize(int sp) {
        readerSp = Math.max(13, Math.min(28, sp));
        if (readerBody != null) readerBody.setTextSize(TypedValue.COMPLEX_UNIT_SP, readerSp);
    }

    private void toast(String m) {
        try { Toast.makeText(BrowserActivity.this, m, Toast.LENGTH_SHORT).show(); } catch (Exception ignored) {}
    }

    private void toggleReader() {
        if (readerOn) { closeReader(); return; }
        if (web == null || web.getUrl() == null) return;
        web.evaluateJavascript(READER_JS, value -> {
            try {
                if (value == null || value.equals("null") || value.isEmpty()) { toast("Modo leitura indisponível nesta página"); return; }
                String inner = new org.json.JSONArray("[" + value + "]").getString(0);
                org.json.JSONObject o = new org.json.JSONObject(inner);
                if (o.has("error")) { toast("Modo leitura indisponível nesta página"); return; }
                org.json.JSONArray lines = o.optJSONArray("lines");
                if (lines == null || lines.length() == 0) { toast("Pouco texto nesta página para o modo leitura"); return; }
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < lines.length(); i++) sb.append(lines.optString(i, "")).append("\n\n");
                String text = sb.toString().trim();
                if (text.length() < 60) { toast("Pouco texto nesta página para o modo leitura"); return; }
                String ttl = o.optString("title", "");
                String host = "";
                try { host = Uri.parse(web.getUrl()).getHost(); } catch (Exception ignored) {}
                if (host == null) host = "";
                rdTitle.setText((ttl.isEmpty() ? "Modo leitura" : ttl) + (host.isEmpty() ? "" : "  ·  " + host));
                readerBody.setText(text);
                readerBody.setTextSize(TypedValue.COMPLEX_UNIT_SP, readerSp);
                readerScroll.scrollTo(0, 0);
                readerOn = true;
                readerWrap.setVisibility(View.VISIBLE);
                web.setVisibility(View.GONE);
                if (bar != null) bar.setVisibility(View.GONE);
                if (readBtn != null) readBtn.setTextColor(Color.parseColor("#5AA9FF"));
            } catch (Exception e) { toast("Modo leitura indisponível nesta página"); }
        });
    }

    private void closeReader() {
        readerOn = false;
        if (readerWrap != null) readerWrap.setVisibility(View.GONE);
        if (web != null) web.setVisibility(View.VISIBLE);
        if (readBtn != null) readBtn.setTextColor(Color.parseColor("#EAF0FF"));
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private void hideSystemBars() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            @SuppressWarnings("deprecation")
            int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
            w.getDecorView().setSystemUiVisibility(flags);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        hideSystemBars();
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.onPause();
            try { CookieManager.getInstance().flush(); } catch (Exception ignored) {}
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            try { web.stopLoading(); } catch (Exception ignored) {}
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (addr != null && addr.hasFocus()) { addr.clearFocus(); hideKeyboard(); return; }
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        super.onBackPressed();
    }

    private void hideKeyboard() {
        try {
            InputMethodManager im = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
            if (im != null && addr != null) im.hideSoftInputFromWindow(addr.getWindowToken(), 0);
        } catch (Exception ignored) {}
    }
}
