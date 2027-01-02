package com.dusti.walk;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Full-screen landscape shell: shows the web game from the APK's own files, works without a network. */
public class MainActivity extends Activity {
    private static final String TAG = "Dusti";
    /** address reserved by Google for content inside an app; it never leaves the phone */
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html?app=1";
    private FrameLayout root;
    private WebView web;
    private long backAt;
    private int crashes;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams p = w.getAttributes();
        if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        p.preferredRefreshRate = 60f; // even pacing and less heat on 120 Hz screens
        w.setAttributes(p);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(16, 26, 33));
        setContentView(root);
        fullScreen();
        open();
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(16, 26, 33));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setLongClickable(true);
        web.setOnLongClickListener(v -> true); // no text selection while a finger rests on the joystick
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) {
                Log.println(m.messageLevel() == ConsoleMessage.MessageLevel.ERROR ? Log.ERROR : Log.INFO, TAG, m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(START);
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return null;
            String file = HOST.equals(u.getHost()) ? AssetReply.file(u.getPath()) : null;
            String range = null;
            for (Map.Entry<String, String> h : r.getRequestHeaders().entrySet()) if ("range".equalsIgnoreCase(h.getKey())) range = h.getValue();
            return file == null ? missing(String.valueOf(u)) : serve(file, range);
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            Log.e(TAG, "renderer gone, crash=" + d.didCrash());
            root.removeView(v);
            v.destroy();
            if (v == web) web = null;
            if (++crashes > 2) { Toast.makeText(MainActivity.this, R.string.no_memory, Toast.LENGTH_LONG).show(); finish(); return true; }
            Toast.makeText(MainActivity.this, R.string.restart, Toast.LENGTH_LONG).show();
            open();
            return true;
        }
    }

    private WebResourceResponse serve(String file, String range) {
        try {
            InputStream in = getAssets().open(file, AssetManager.ACCESS_STREAMING);
            AssetReply a = AssetReply.of(range, in.available());
            String type = AssetReply.type(file);
            Map<String, String> h = new HashMap<>();
            h.put("Accept-Ranges", "bytes");
            h.put("Cache-Control", "no-store");
            h.put("Content-Length", String.valueOf(a.count));
            if (a.contentRange != null) h.put("Content-Range", a.contentRange);
            if (a.from > 0) { long left = a.from; while (left > 0) { long n = in.skip(left); if (n <= 0) break; left -= n; } }
            return new WebResourceResponse(type, AssetReply.text(type) ? "utf-8" : null, a.status, a.reason, h, a.status == 206 ? new Part(in, a.count) : in);
        } catch (IOException e) { return missing(file); }
    }

    private static WebResourceResponse missing(String what) {
        Log.w(TAG, "no such file: " + what);
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    /** the first `left` bytes of a stream */
    private static final class Part extends FilterInputStream {
        private long left;
        Part(InputStream in, long count) { super(in); left = count; }
        @Override public int read() throws IOException { if (left <= 0) return -1; int b = super.read(); if (b >= 0) left--; return b; }
        @Override public int read(byte[] b, int off, int len) throws IOException { if (left <= 0) return -1; int n = super.read(b, off, (int) Math.min(len, left)); if (n > 0) left -= n; return n; }
        @Override public int available() throws IOException { return (int) Math.min(left, super.available()); }
    }

    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) fullScreen(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) { root.removeView(web); web.destroy(); web = null; } super.onDestroy(); }

    @Override public void onBackPressed() {
        if (web == null) { leave(); return; }
        // the game closes its map or menu first
        web.evaluateJavascript("!!(window.dustiBack&&dustiBack())", done -> { if (!"true".equals(done)) leave(); });
    }

    private void leave() {
        long now = SystemClock.elapsedRealtime();
        if (now - backAt < 2500) { finish(); return; }
        backAt = now;
        Toast.makeText(this, R.string.back, Toast.LENGTH_SHORT).show();
    }
}
