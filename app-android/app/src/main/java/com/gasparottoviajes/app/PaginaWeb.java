package com.gasparottoviajes.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.print.PrintManager;
import android.view.HapticFeedbackConstants;
import android.view.LayoutInflater;
import android.view.View;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

/** Una página de la web adentro de la app: silueta mientras carga, aviso sin conexión y los mensajes de assets/app.js. */
@SuppressLint("ViewConstructor")
final class PaginaWeb extends FrameLayout {
    interface Casa {
        /** true si la app se encarga del enlace; false para abrirlo en esta misma página. */
        boolean enlace(PaginaWeb p, Uri u);
        default void datos(PaginaWeb p, String url, String titulo, String foto, double precio, String wa) {}
        default void pagada(PaginaWeb p) {}
        default void ventana(PaginaWeb p, boolean abierta) {}
        default void lista(PaginaWeb p) {}
        default void bajada(PaginaWeb p, int y) {}
    }

    private static String guion;
    final WebView web;
    private final Activity a;
    private final Casa casa;
    private final Esqueleto silueta;
    private final SwipeRefreshLayout tirar;
    private View aviso;
    private boolean fallo, alInicio;
    private String url;

    @SuppressLint("SetJavaScriptEnabled")
    PaginaWeb(Activity a, Casa casa, boolean ficha, boolean conTirar) {
        super(a);
        this.a = a; this.casa = casa;
        web = new WebView(a);
        web.setBackgroundColor(Color.WHITE);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        if (conTirar) {
            tirar = new SwipeRefreshLayout(a);
            tirar.setColorSchemeColors(a.getColor(R.color.marca));
            tirar.addView(web, new LayoutParams(-1, -1));
            tirar.setOnRefreshListener(this::recargar);
            addView(tirar, new LayoutParams(-1, -1));
        } else { tirar = null; addView(web, new LayoutParams(-1, -1)); }
        silueta = new Esqueleto(a, ficha);
        addView(silueta, new LayoutParams(-1, -1));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setUserAgentString(s.getUserAgentString() + " GasparottoApp/" + BuildConfig.VERSION_NAME);

        Set<String> origen = Collections.singleton(BuildConfig.WEB);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
            WebViewCompat.addWebMessageListener(web, "GVApp", origen, (v, msg, o, principal, r) -> { if (principal) mensaje(msg.getData()); });
        alInicio = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
        if (alInicio) WebViewCompat.addDocumentStartJavaScript(web, guion(a), origen);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Cliente());
        web.setDownloadListener((u, ua, cd, mime, largo) -> Fuera.abrir(a, Uri.parse(u)));
        web.setOnScrollChangeListener((v, x, y, ox, oy) -> casa.bajada(this, y));
    }

    private static String guion(Context c) {
        if (guion == null) try (InputStream in = c.getAssets().open("app.js")) {
            ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] t = new byte[4096]; int n;
            while ((n = in.read(t)) > 0) b.write(t, 0, n);
            guion = b.toString("UTF-8");
        } catch (IOException e) { guion = ""; }
        return guion;
    }

    private void mensaje(String d) {
        try {
            JSONObject j = new JSONObject(String.valueOf(d));
            switch (j.optString("t")) {
                case "pagina": casa.datos(this, j.optString("url"), j.optString("titulo").replaceAll("\\s+", " ").trim(), j.optString("foto"), j.optDouble("precio", 0), j.optString("wa")); break;
                case "ventana": casa.ventana(this, j.optBoolean("v")); if (tirar != null) tirar.setEnabled(!j.optBoolean("v")); break;
                case "copiar":
                    ((ClipboardManager) a.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText(a.getString(R.string.app_name), j.optString("s")));
                    performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
                    // Desde Android 13 el propio celular muestra qué se copió.
                    if (Build.VERSION.SDK_INT < 33) Toast.makeText(a, R.string.copiado, Toast.LENGTH_SHORT).show();
                    break;
                case "reserva": { Reserva r = Reserva.nueva(a, j); if (r != null) Avisos.esperarPago(a, r.id()); break; }
                case "estado": {
                    int id = j.optInt("id"); String v = j.optString("v");
                    if (id == 0 || !Reserva.estado(a, id, v)) break;
                    if (v.equals(Reserva.PAGADA)) { performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); Avisos.recordar(a, Reserva.una(a, id)); casa.pagada(this); } else Avisos.olvidar(a, id);
                    break;
                }
                case "calendario": { Reserva r = Reserva.una(a, j.optInt("id")); if (r != null) Fuera.calendario(a, r); break; }
                case "imprimir": ((PrintManager) a.getSystemService(Context.PRINT_SERVICE)).print(a.getString(R.string.voucher), web.createPrintDocumentAdapter("voucher-gasparotto"), null); break;
                default: break;
            }
        } catch (JSONException e) { /* mensaje que no es de app.js */ }
    }

    void abrir(String u) { url = u; fallo = false; mostrarSilueta(); web.loadUrl(u); }
    void recargar() { if (fallo || web.getUrl() == null) abrir(url); else web.reload(); }
    void js(String c) { web.evaluateJavascript(c, null); }
    String direccion() { return fallo || web.getUrl() == null ? url : web.getUrl(); }
    boolean atras() { if (fallo || !web.canGoBack()) return false; web.goBack(); return true; }
    void cerrar() { removeAllViews(); web.stopLoading(); web.destroy(); }

    private void mostrarSilueta() { if (aviso != null) aviso.setVisibility(GONE); silueta.animate().cancel(); silueta.setAlpha(1); silueta.setVisibility(VISIBLE); }
    private void mostrarPagina() {
        if (silueta.getVisibility() == VISIBLE) silueta.animate().alpha(0).setDuration(180).withEndAction(() -> silueta.setVisibility(GONE));
        if (aviso != null) aviso.setVisibility(GONE);
        if (tirar != null) tirar.setRefreshing(false);
        casa.lista(this);
    }
    private void mostrarAviso() {
        if (aviso == null) {
            aviso = LayoutInflater.from(a).inflate(R.layout.aviso, this, false);
            ((ImageView) aviso.findViewById(R.id.icono)).setImageResource(R.drawable.ic_sin_conexion);
            ((TextView) aviso.findViewById(R.id.titulo)).setText(R.string.sin_red);
            ((TextView) aviso.findViewById(R.id.texto)).setText(R.string.sin_red_txt);
            Button b = aviso.findViewById(R.id.boton); b.setText(R.string.reintentar); b.setOnClickListener(v -> abrir(url));
            addView(aviso);
        }
        aviso.setVisibility(VISIBLE);
        if (tirar != null) tirar.setRefreshing(false);
        casa.lista(this);
    }

    private final class Cliente extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!r.isForMainFrame()) return !("https".equals(u.getScheme()) || "http".equals(u.getScheme()) || "about".equals(u.getScheme()));
            if (!Sitio.propia(u) || Sitio.camino(u).startsWith("/admin")) { Fuera.abrir(a, u); return true; }
            return !r.isRedirect() && casa.enlace(PaginaWeb.this, u);
        }
        @Override public void onPageStarted(WebView v, String u, Bitmap icono) { fallo = false; if (!alInicio) js(guion(a)); }
        @Override public void onPageCommitVisible(WebView v, String u) { if (fallo) return; if (!alInicio) js(guion(a)); url = u; mostrarPagina(); }
        @Override public void onPageFinished(WebView v, String u) { if (!fallo && silueta.getVisibility() == VISIBLE) mostrarPagina(); }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            fallo = true; url = r.getUrl().toString(); mostrarAviso();
        }
        // Si Android le saca la memoria a la página, se vuelve a armar la pantalla en vez de cerrarse la app.
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { a.recreate(); return true; }
    }
}
