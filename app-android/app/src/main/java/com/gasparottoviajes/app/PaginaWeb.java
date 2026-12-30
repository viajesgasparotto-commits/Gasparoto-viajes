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
import android.webkit.WebResourceResponse;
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
        /** Mensajes de las pantallas propias. */
        default void pedido(PaginaWeb p, String que, JSONObject j) {}
        /** Reserva, pago o fotos a pantalla completa. */
        default void ventana(PaginaWeb p, boolean abierta, boolean fotos) {}
        /** La ficha del paseo quedó armada (o hubo que dejar la página de la web). */
        default void ficha(PaginaWeb p, boolean armada) {}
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
    private boolean fallo, alInicio, esperaFicha, guardada; // guardada: se está mostrando el voucher que quedó en el celular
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
            // Al tirar para abajo se piden los precios de nuevo aunque sean recientes.
            tirar.setOnRefreshListener(() -> { web.evaluateJavascript("(function(){var k='lista_'+LG,g=guardado(k);if(g){g.t=0;guardar(k,g)}})()", r -> recargar()); });
            addView(tirar, new LayoutParams(-1, -1));
        } else { tirar = null; addView(web, new LayoutParams(-1, -1)); }
        silueta = new Esqueleto(a, ficha);
        addView(silueta, new LayoutParams(-1, -1));
        silueta.setVisibility(GONE);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setTextZoom(Math.min(s.getTextZoom(), 130)); // respeta la letra grande del celular, hasta donde el diseño aguanta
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
        if (guion == null) try { guion = "window.__gvFichaCss=" + JSONObject.quote(archivo(c, "ficha.css")) + ";" + archivo(c, "app.js") + archivo(c, "ficha.js"); } catch (IOException e) { guion = ""; }
        return guion;
    }
    private static String archivo(Context c, String n) throws IOException {
        try (InputStream in = c.getAssets().open(n)) {
            ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] t = new byte[8192]; int k;
            while ((k = in.read(t)) > 0) b.write(t, 0, k);
            return b.toString("UTF-8");
        }
    }

    private void mensaje(String d) {
        try {
            JSONObject j = new JSONObject(String.valueOf(d));
            switch (j.optString("t")) {
                case "pagina": casa.datos(this, j.optString("url"), j.optString("titulo").replaceAll("\\s+", " ").trim(), j.optString("foto"), j.optDouble("precio", 0), j.optString("wa")); break;
                case "ficha": casa.ficha(this, j.optBoolean("v")); if (esperaFicha) { esperaFicha = false; postDelayed(this::mostrarPagina, 60); } break;
                case "ventana": casa.ventana(this, j.optBoolean("v"), j.optBoolean("fotos")); if (tirar != null) tirar.setEnabled(!j.optBoolean("v")); break;
                case "copiar":
                    ((ClipboardManager) a.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText(a.getString(R.string.app_name), j.optString("s")));
                    performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
                    // Desde Android 13 el propio celular muestra qué se copió.
                    if (Build.VERSION.SDK_INT < 33) Toast.makeText(a, R.string.copiado, Toast.LENGTH_SHORT).show();
                    break;
                case "buscar": case "favorito": case "whatsapp": casa.pedido(this, j.optString("t"), j); break;
                case "resena": Avisos.guardarResena(a, j.optString("url")); break;
                case "empezo": Avisos.dejada(a, j.optString("url"), j.optString("titulo"), j.optString("fecha")); break;
                case "reserva": { Reserva r = Reserva.nueva(a, j); if (r != null) { Avisos.termino(a); Avisos.esperarPago(a, r.id()); } break; }
                case "estado": {
                    int id = j.optInt("id"); String v = j.optString("v");
                    if (id == 0 || !Reserva.estado(a, id, v)) break;
                    if (v.equals(Reserva.PAGADA)) { performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); Reserva r = Reserva.una(a, id); Avisos.recordar(a, r); if (Avisos.enPantalla > 0) casa.pagada(this); else Avisos.pagada(a, r); } else Avisos.olvidar(a, id);
                    break;
                }
                case "calendario": { Reserva r = Reserva.una(a, j.optInt("id")); if (r != null) Fuera.calendario(a, r); break; }
                case "imprimir": ((PrintManager) a.getSystemService(Context.PRINT_SERVICE)).print(a.getString(R.string.voucher), web.createPrintDocumentAdapter("voucher-gasparotto"), null); break;
                default: break;
            }
        } catch (JSONException e) { /* mensaje que no es de app.js */ }
    }

    void abrir(String u) { url = u; fallo = false; guardada = false; esperaFicha = alInicio && Sitio.paseo(Uri.parse(u)); if (!u.startsWith(BuildConfig.WEB + "/_app/")) mostrarSilueta(); web.loadUrl(u); }
    void recargar() { if (fallo || web.getUrl() == null) abrir(url); else web.reload(); }
    void js(String c) { web.evaluateJavascript(c, null); }
    String direccion() { return fallo || web.getUrl() == null ? url : web.getUrl(); }
    boolean atras() { if (fallo || guardada || !web.canGoBack()) return false; web.goBack(); return true; }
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

    /** Las pantallas propias viven dentro de la app y comparten origen con la web, así pueden leer sus páginas. */
    private static WebResourceResponse propia(Context c, Uri u) {
        if (!Sitio.propia(u) || u.getPath() == null || !u.getPath().startsWith("/_app/")) return null;
        String f = String.valueOf(u.getLastPathSegment());
        if (f.equals("inicio") || f.equals("paseos")) f += ".html";
        String tipo = f.endsWith(".html") ? "text/html" : f.endsWith(".css") ? "text/css" : f.endsWith(".js") ? "text/javascript" : f.endsWith(".webp") ? "image/webp" : f.endsWith(".woff2") ? "font/woff2" : null;
        if (tipo == null || !f.matches("[a-z0-9-]+\\.[a-z0-9]+")) return null;
        try { return new WebResourceResponse(tipo, tipo.startsWith("text") ? "utf-8" : null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), c.getAssets().open("pantallas/" + f)); } catch (IOException e) { return null; }
    }

    private final class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return propia(a, r.getUrl()); }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!r.isForMainFrame()) return !("https".equals(u.getScheme()) || "http".equals(u.getScheme()) || "about".equals(u.getScheme()));
            if (!Sitio.propia(u) || Sitio.camino(u).startsWith("/admin")) { Fuera.abrir(a, u); return true; }
            return !r.isRedirect() && casa.enlace(PaginaWeb.this, u);
        }
        @Override public void onPageStarted(WebView v, String u, Bitmap icono) { fallo = false; if (!alInicio) js(guion(a)); }
        @Override public void onPageCommitVisible(WebView v, String u) { if (fallo) return; if (!alInicio) js(guion(a)); url = u; if (!esperaFicha) mostrarPagina(); }
        @Override public void onPageFinished(WebView v, String u) { esperaFicha = false; if (!fallo && silueta.getVisibility() == VISIBLE) mostrarPagina(); }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            String guardado = Reserva.voucherGuardado(a, r.getUrl());
            if (guardado != null) { guardada = true; web.loadDataWithBaseURL(r.getUrl().toString(), guardado, "text/html", "utf-8", null); return; } // voucher sin conexión
            fallo = true; url = r.getUrl().toString(); mostrarAviso();
        }
        // Si Android le saca la memoria a la página, se vuelve a armar la pantalla en vez de cerrarse la app.
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { a.recreate(); return true; }
    }
}
