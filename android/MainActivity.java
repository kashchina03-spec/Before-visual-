package com.shivacutlab.creator;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import android.util.Base64;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private static final int SELECT = 100, SAVE = 101;
    private byte[] pending;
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
        browser.addJavascriptInterface(new ExportBridge(), "CutLabExport");
        browser.loadUrl(HOME);
    }

    // Only the bundled page can run here. The user chooses the destination for each PNG.
    private final class ExportBridge {
        @JavascriptInterface public void savePNG(String encoded) {
            if (encoded == null || encoded.length() > 12582912) {
                runOnUiThread(() -> message("PNG is too large. Try one graphic."));
                return;
            }
            final byte[] bytes;
            try {
                bytes = Base64.decode(encoded, Base64.DEFAULT);
            } catch (IllegalArgumentException ignored) { return; }
            if (bytes.length < 24 || bytes[0] != (byte)137 || bytes[1] != 80 ||
                    bytes[2] != 78 || bytes[3] != 71 || bytes[4] != 13 || bytes[5] != 10 ||
                    bytes[6] != 26 || bytes[7] != 10) return;
            runOnUiThread(() -> {
                if (pending != null || isFinishing() || isDestroyed()) return;
                pending = bytes;
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("image/png")
                        .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
                        .putExtra(Intent.EXTRA_TITLE, "CutLab-" + System.currentTimeMillis() + ".png");
                try {
                    startActivityForResult(save, SAVE);
                } catch (ActivityNotFoundException ex) {
                    pending = null;
                    message("No file manager found.");
                }
            });
        }
    }

    private void message(String text) {
        Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
    }

    private void saveResult(Uri dest) {
        byte[] bytes = pending;
        pending = null;
        if (bytes == null || dest == null || !"content".equals(dest.getScheme())) return;
        new Thread(() -> {
            try (OutputStream out = getContentResolver().openOutputStream(dest, "wt")) {
                if (out == null) throw new IOException();
                out.write(bytes);
            } catch (IOException | RuntimeException ex) {
                runOnUiThread(() -> message("PNG could not be saved. Try a local folder."));
                return;
            }
            runOnUiThread(() -> message("Transparent PNG saved."));
        }).start();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == SAVE) {
            saveResult(result == RESULT_OK && data != null ? data.getData() : null);
            return;
        }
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
