package app.yueji.calendar;
import android.app.Activity;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.io.*;

public class MainActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/index.html";
    private static final String LOCAL = "file:///android_asset/index.html";
    private WebView web;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private long scheduled;
    private final Runnable alert = () -> {
        if (isDestroyed() || scheduled == 0 || System.currentTimeMillis() - scheduled > 5000) return;
        Vibrator vibration = (Vibrator)getSystemService(VIBRATOR_SERVICE);
        if (vibration != null && vibration.hasVibrator())
            vibration.vibrate(VibrationEffect.createWaveform(new long[]{0,180,100,220},-1));
        try {
            android.media.ToneGenerator tone = new android.media.ToneGenerator(android.media.AudioManager.STREAM_NOTIFICATION, 85);
            tone.startTone(android.media.ToneGenerator.TONE_PROP_BEEP2, 450);
            handler.postDelayed(tone::release, 800);
        } catch (RuntimeException ignored) {}
    };
    public class RestTimer {
        @JavascriptInterface public void schedule(long end) {
            handler.post(() -> {
                if (isDestroyed() || end == scheduled) return;
                handler.removeCallbacks(alert);
                scheduled = end;
                long delay = end - System.currentTimeMillis();
                if (end > 0 && delay > -1500 && delay <= 86400000)
                    handler.postDelayed(alert, Math.max(0,delay));
            });
        }
    }
    private boolean local;
    private boolean failed;
    private void openLocal() {
        local = true;
        getPreferences(0).edit().putBoolean("local", true).apply();
        web.loadUrl(LOCAL);
    }
    private void showFailure(int code) {
        if (failed || isFinishing() || isDestroyed()) return;
        failed = true;
        android.content.pm.PackageInfo provider = WebView.getCurrentWebViewPackage();
        String version = provider == null ? "未知" : provider.versionName;
        new android.app.AlertDialog.Builder(this).setTitle("月迹启动失败")
            .setMessage("请更新 Android 系统 WebView 后重试。\n错误码 " + code + " · WebView " + version)
            .setPositiveButton("重试", (dialog, which) -> recreate())
            .setNegativeButton("关闭", (dialog, which) -> finish())
            .setCancelable(false).show();
    }
    private float startX, startY, density;
    private int edge;
    public void onCreate(Bundle state) {
        super.onCreate(state);
        density = getResources().getDisplayMetrics().density;
        web = new WebView(this);
        web.addJavascriptInterface(new RestTimer(), "YuejiTimer");
        WebSettings prefs = web.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() {
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return !LOCAL.equals(request.getUrl().toString());
            }
            public void onReceivedError(WebView v, WebResourceRequest request, WebResourceError error) {
                if (!request.isForMainFrame()) return;
                if (!local) v.post(() -> { if (!local) openLocal(); });
                else if (LOCAL.equals(request.getUrl().toString())) showFailure(error.getErrorCode());
            }
            public void onPageFinished(WebView v, String url) {
                boolean wasLocal = local;
                if (wasLocal && !LOCAL.equals(url)) return;
                v.postDelayed(() -> {
                    if (isDestroyed() || isFinishing() || local != wasLocal) return;
                    v.evaluateJavascript("!!document.querySelector('button.settings')", result -> {
                        if (local != wasLocal || "true".equals(result)) return;
                        if (!local) openLocal();
                        else showFailure(101);
                    });
                }, 2500);
            }
        });
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(web);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v,w) -> {
                android.graphics.Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
            web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) registerBack();
        // New installs open the packaged file. Keep the original storage origin on upgrades.
        boolean upgrade = false;
        try {
            android.content.pm.PackageInfo pkg = getPackageManager().getPackageInfo(getPackageName(), 0);
            upgrade = pkg.firstInstallTime < pkg.lastUpdateTime;
        } catch (android.content.pm.PackageManager.NameNotFoundException ignored) {}
        if (!upgrade || getPreferences(0).getBoolean("local", false)) {
            openLocal();
            return;
        }
        try (InputStream input = getAssets().open("index.html");
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            int n;
            while ((n=input.read(buf))!=-1) out.write(buf,0,n);
            web.loadDataWithBaseURL(HOME, out.toString("UTF-8"), "text/html", "UTF-8", HOME);
        } catch (IOException ex) { openLocal(); }
    }
    private void registerBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
    }
    private void back() {
        web.evaluateJavascript("window.yuejiBack && window.yuejiBack()", result -> {
            if ("false".equals(result)) moveTaskToBack(true);
        });
    }
    public void onBackPressed() { back(); }
    public boolean dispatchTouchEvent(MotionEvent e) {
        int action = e.getActionMasked();
        if (action == MotionEvent.ACTION_DOWN) {
            startX = e.getX();
            startY = e.getY();
            edge = startX < 24*density ? 1 : startX > getWindow().getDecorView().getWidth()-24*density ? -1 : 0;
        } else if (action == MotionEvent.ACTION_CANCEL || e.getPointerCount()>1) edge=0;
        else if (edge!=0 && action == MotionEvent.ACTION_UP) {
            float dx = (e.getX()-startX)*edge;
            if (dx > 60*density && dx > 2*Math.abs(e.getY()-startY)) {
                MotionEvent cancel = MotionEvent.obtain(e);
                cancel.setAction(MotionEvent.ACTION_CANCEL);
                super.dispatchTouchEvent(cancel);
                cancel.recycle();
                back();
                return true;
            }
        }
        return super.dispatchTouchEvent(e);
    }
    protected void onDestroy() {
        ((ViewGroup)web.getParent()).removeView(web);
        handler.removeCallbacks(alert);
        web.destroy();
        super.onDestroy();
    }
}
