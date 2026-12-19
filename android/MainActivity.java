package com.shivacutlab.contrast;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import java.io.ByteArrayInputStream;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final int SELECT = 100;
    private static final String HOME = "https://appassets.androidplatform.net/index.html";
    private WebView browser;
    private ValueCallback<Uri[]> picker;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        browser = new WebView(this);
        browser.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                         insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(browser);
        WebSettings settings = browser.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        browser.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                if (req.isForMainFrame() && HOME.equals(req.getUrl().toString())) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html"));
                    } catch (IOException e) {
                        throw new IllegalStateException("Missing bundled page", e);
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }
        });
        browser.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView web, ValueCallback<Uri[]> callback,
                                                        FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                        .putExtra(Intent.EXTRA_LOCAL_ONLY, true);
                try {
                    startActivityForResult(intent, SELECT);
                } catch (ActivityNotFoundException e) {
                    picker = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });
        browser.loadUrl(HOME);
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != SELECT || picker == null) return;
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        boolean valid = false;
        if (uri != null && "content".equals(uri.getScheme())) {
            try {
                String mime = getContentResolver().getType(uri);
                valid = mime != null && mime.startsWith("image/");
            } catch (SecurityException ignored) { }
        }
        picker.onReceiveValue(valid ? new Uri[]{uri} : null);
        picker = null;
    }

    @Override protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        browser.destroy();
        super.onDestroy();
    }
}
