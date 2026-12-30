package com.gasparottoviajes.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.InputMethodManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.os.LocaleListCompat;
import androidx.core.view.WindowCompat;
import androidx.core.splashscreen.SplashScreen;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import com.google.android.material.snackbar.Snackbar;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Pantalla principal: cinco secciones con su menú abajo. Cada sección guarda dónde quedó el visitante. */
public class MainActivity extends AppCompatActivity implements PaginaWeb.Casa {
    private static final int[] BOTONES = {R.id.nav_inicio, R.id.nav_paseos, R.id.nav_favoritos, R.id.nav_viaje, R.id.nav_mas};
    private static final int[] TITULOS = {0, 0, R.string.favoritos, R.string.mi_viaje, R.string.mas};
    private static final String[] MONEDAS = {"BRL", "ARS", "USD"}, MONEDAS_TXT = {"R$ · Real", "$ · Peso argentino", "US$ · Dólar"};
    private static final String[] IDIOMAS = {"pt", "es", "en"}, IDIOMAS_TXT = {"Português", "Español", "English"};

    private final View[] vistas = new View[5];
    private final PaginaWeb[] paginas = new PaginaWeb[2];
    private FrameLayout cuerpo;
    private BottomNavigationView nav;
    private View raiz, barra, raya;
    private int alto; // lo que ocupa la hora
    private TextView titulo, monedaTxt;
    private View filaMoneda;
    private Lista favoritos;
    private VistaViaje viaje;
    final ActivityResultLauncher<String> permiso = registerForActivityResult(new ActivityResultContracts.RequestPermission(), si -> { if (si) Avisos.novedades(this); });
    private int actual = -1;
    private boolean listo, buscarAlCargar, horaOscura;
    String wa = "https://wa.me/541164199083"; // se actualiza con el número que muestra la web

    @Override protected void onCreate(Bundle antes) {
        SplashScreen inicio = SplashScreen.installSplashScreen(this);
        Pantalla.preparar(this);
        super.onCreate(antes);
        setContentView(R.layout.principal);
        long t0 = SystemClock.uptimeMillis();
        inicio.setKeepOnScreenCondition(() -> !listo && SystemClock.uptimeMillis() - t0 < 3500);
        cuerpo = findViewById(R.id.cuerpo); nav = findViewById(R.id.nav); barra = findViewById(R.id.barra); raiz = findViewById(R.id.raiz);
        titulo = findViewById(R.id.titulo); raya = findViewById(R.id.raya);
        Pantalla.bordes(raiz, (arriba, abajo, teclado) -> { alto = arriba; hora(); nav.setPadding(0, 0, 0, abajo); nav.setVisibility(teclado ? View.GONE : View.VISIBLE); raya.setVisibility(nav.getVisibility()); });
        nav.setOnItemSelectedListener(i -> { for (int s = 0; s < 5; s++) if (BOTONES[s] == i.getItemId()) tocar(s); return true; });
        for (int b : BOTONES) nav.findViewById(b).setOnLongClickListener(v -> true); // sin el cartelito con el nombre repetido
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (actual <= Sitio.PASEOS && paginas[actual].atras()) return;
                if (actual != Sitio.INICIO) irA(Sitio.INICIO, null); else moveTaskToBack(true);
            }
        });
        irA(antes == null ? Sitio.INICIO : antes.getInt("seccion"), null);
        if (antes == null) entrada(getIntent());
        Avisos.novedades(this);
        if (antes == null) Avisos.abrio(this);
        raiz.postDelayed(() -> { if (!isFinishing() && !isDestroyed()) Avisos.ofrecer(this, permiso, 0); }, 2500);
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putInt("seccion", actual); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); entrada(i); }
    @Override protected void onResume() { super.onResume(); marcar(); if (actual >= 0 && actual <= Sitio.PASEOS) paginas[actual].js("window.gvMostrar&&gvMostrar()"); if (favoritos != null) favoritos.leer(); if (viaje != null) viaje.leer(); }
    @Override protected void onStart() { super.onStart(); Avisos.enPantalla++; }
    @Override protected void onStop() { super.onStop(); Avisos.enPantalla--; }
    @Override protected void onDestroy() { for (PaginaWeb p : paginas) if (p != null) p.cerrar(); super.onDestroy(); }

    /** Se abrió desde un enlace, un acceso directo del ícono o una página de la app. */
    private void entrada(Intent i) {
        int novedad = i.getIntExtra("novedad", 0); if (novedad > 0) { i.removeExtra("novedad"); Avisos.abierta(novedad); }
        Uri u = i.getData();
        if (Sitio.propia(u)) { int s = Sitio.seccion(u); if (s >= 0) irA(s, u.toString()); else DetalleActivity.abrir(this, u.toString()); return; }
        if (i.getBooleanExtra("resena", false)) { String r = Avisos.resena(this); if (r != null) Fuera.abrir(this, Uri.parse(r)); return; }
        String camino = i.getStringExtra("camino");
        if (camino != null && camino.startsWith("/paquetes/categoria/")) { irA(Sitio.PASEOS, Sitio.url(this, camino)); return; }
        Object s = i.getExtras() == null ? null : i.getExtras().get("seccion");
        if (s != null) try { int n = Integer.parseInt(String.valueOf(s)); if (n >= 0 && n < 5) irA(n, null); } catch (NumberFormatException e) { /* queda donde estaba */ }
    }

    private void tocar(int s) {
        nav.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        if (s != actual) { irA(s, null); return; }
        // Tocar la sección donde ya está: vuelve arriba; si ya estaba arriba, los paseos vuelven a "Todo".
        if (s <= Sitio.PASEOS) paginas[s].js("scrollY>4?scrollTo({top:0,behavior:'smooth'}):window.elegir&&elegir('')");
    }

    void irA(int s, String url) {
        if (vistas[s] == null) {
            if (s <= Sitio.PASEOS) { paginas[s] = new PaginaWeb(this, this, false, true); vistas[s] = paginas[s]; paginas[s].abrir(Sitio.raiz(this, s) + (url == null || s == Sitio.INICIO ? "" : "#c=" + Uri.encode(Sitio.categoria(Uri.parse(url))))); }
            else vistas[s] = s == Sitio.FAVORITOS ? hacerFavoritos() : s == Sitio.VIAJE ? (viaje = new VistaViaje(this)) : hacerMas();
            cuerpo.addView(vistas[s], new FrameLayout.LayoutParams(-1, -1));
        } else if (url != null && s == Sitio.PASEOS) paginas[s].js("location.replace('#c=" + Uri.encode(Sitio.categoria(Uri.parse(url))) + "')");
        if (s == actual) return;
        for (int i = 0; i < 5; i++) if (vistas[i] != null) vistas[i].setVisibility(i == s ? View.VISIBLE : View.GONE);
        if (actual >= 0) { vistas[s].setAlpha(0); vistas[s].animate().alpha(1).setDuration(160); }
        actual = s;
        nav.getMenu().getItem(s).setChecked(true);
        barra.setVisibility(s <= Sitio.PASEOS ? View.GONE : View.VISIBLE);
        if (s > Sitio.PASEOS) titulo.setText(TITULOS[s]);
        else { marcar(); paginas[s].js("window.gvMostrar&&gvMostrar()"); }
        hora();
        if (s == Sitio.FAVORITOS) { favoritos.leer(); favoritos.renovar(); }
        if (s == Sitio.VIAJE) viaje.leer();
        if (s == Sitio.MAS) leerMoneda();
    }

    /** La portada y los paseos llegan hasta el borde de arriba: la hora se lee en blanco sobre la foto y oscura en el resto. */
    private void hora() {
        boolean propia = actual <= Sitio.PASEOS;
        raiz.setPadding(raiz.getPaddingLeft(), propia ? 0 : alto, raiz.getPaddingRight(), raiz.getPaddingBottom());
        float dp = getResources().getDisplayMetrics().density;
        for (PaginaWeb p : paginas) if (p != null) p.js("window.gvArriba&&gvArriba(" + Math.round(alto / dp) + ")");
        horaOscura = actual != Sitio.INICIO || paginas[Sitio.INICIO] == null || paginas[Sitio.INICIO].web.getScrollY() > 168 * dp;
        WindowCompat.getInsetsController(getWindow(), raiz).setAppearanceLightStatusBars(horaOscura);
    }

    /** Les cuenta a las pantallas propias qué paseos tienen el corazón. */
    private void marcar() {
        JSONArray l = new JSONArray();
        for (Favoritos.Paseo f : Favoritos.todos(this)) l.put(String.valueOf(Uri.parse(f.url).getLastPathSegment()));
        for (PaginaWeb p : paginas) if (p != null) p.js("window.gvFavoritos&&gvFavoritos(" + l + ")");
    }

    // ---- Pantallas propias (assets/pantallas)
    @Override public boolean enlace(PaginaWeb p, Uri u) {
        int s = Sitio.seccion(u);
        if (s < 0) DetalleActivity.abrir(this, u.toString()); else irA(s, u.toString());
        return true;
    }
    @Override public void datos(PaginaWeb p, String url, String t, String foto, double precio, String w) { if (w.startsWith("https://wa.me/")) wa = w; }
    @Override public void bajada(PaginaWeb p, int y) { if (p == paginas[Sitio.INICIO] && actual == Sitio.INICIO && horaOscura != y > 168 * getResources().getDisplayMetrics().density) hora(); }
    @Override public void lista(PaginaWeb p) {
        listo = true; hora(); marcar();
        if (buscarAlCargar && p == paginas[Sitio.PASEOS]) { buscarAlCargar = false; p.postDelayed(this::enfocar, 300); }
    }
    @Override public void pedido(PaginaWeb p, String que, JSONObject j) {
        if (que.equals("whatsapp")) { Fuera.abrir(this, Uri.parse(wa)); return; }
        if (que.equals("buscar")) { buscarAlCargar = paginas[Sitio.PASEOS] == null; irA(Sitio.PASEOS, null); if (!buscarAlCargar) enfocar(); return; }
        String url = j.optString("url");
        if (!Sitio.propia(Uri.parse(url))) return;
        boolean estaba = Favoritos.esta(this, url);
        nav.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
        if (estaba) Favoritos.sacar(this, url); else { Favoritos.poner(this, new Favoritos.Paseo(url, j.optString("titulo"), j.optString("foto"), j.optDouble("precio", 0)), 0); Fotos.bajar(this, j.optString("foto")); }
        marcar();
        Snackbar s = Snackbar.make(cuerpo, estaba ? R.string.quitado : R.string.guardado, Snackbar.LENGTH_SHORT).setAnchorView(nav);
        if (!estaba) s.setAction(R.string.ver, v -> irA(Sitio.FAVORITOS, null));
        s.show();
        if (!estaba) Avisos.permiso(this, permiso);
    }
    private void enfocar() {
        PaginaWeb p = paginas[Sitio.PASEOS];
        p.web.requestFocus(); p.js("window.gvBuscar&&gvBuscar()");
        p.web.postDelayed(() -> ((InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE)).showSoftInput(p.web, 0), 150);
    }

    // ---- Favoritos
    private View hacerFavoritos() {
        FrameLayout caja = new FrameLayout(this);
        RecyclerView r = new RecyclerView(this);
        r.setLayoutManager(new LinearLayoutManager(this));
        r.setClipToPadding(false);
        r.setPadding(0, (int) (16 * getResources().getDisplayMetrics().density), 0, 0);
        View vacio = LayoutInflater.from(this).inflate(R.layout.aviso, caja, false);
        ((ImageView) vacio.findViewById(R.id.icono)).setImageResource(R.drawable.ic_favorito);
        ((TextView) vacio.findViewById(R.id.titulo)).setText(R.string.sin_favoritos);
        ((TextView) vacio.findViewById(R.id.texto)).setText(R.string.sin_favoritos_txt);
        TextView b = vacio.findViewById(R.id.boton); b.setText(R.string.ver_paseos); b.setOnClickListener(v -> irA(Sitio.PASEOS, null));
        favoritos = new Lista(vacio);
        r.setAdapter(favoritos);
        caja.addView(r, new FrameLayout.LayoutParams(-1, -1)); caja.addView(vacio);
        return caja;
    }

    private final class Lista extends RecyclerView.Adapter<Lista.Fila> {
        private final View vacio;
        private List<Favoritos.Paseo> l = new ArrayList<>();
        Lista(View vacio) { this.vacio = vacio; }

        final class Fila extends RecyclerView.ViewHolder {
            final ImageView foto = itemView.findViewById(R.id.foto); final TextView titulo = itemView.findViewById(R.id.titulo), precio = itemView.findViewById(R.id.precio); final View quitar = itemView.findViewById(R.id.quitar);
            Fila(View v) { super(v); }
        }
        @SuppressWarnings("NotifyDataSetChanged") void leer() { l = Favoritos.todos(MainActivity.this); notifyDataSetChanged(); vacio.setVisibility(l.isEmpty() ? View.VISIBLE : View.GONE); }
        void renovar() { if (!l.isEmpty()) new Thread(() -> { if (Favoritos.renovar(getApplicationContext())) runOnUiThread(() -> { if (!isDestroyed()) leer(); }); }).start(); }
        @Override public int getItemCount() { return l.size(); }
        @Override public Fila onCreateViewHolder(ViewGroup g, int t) { return new Fila(LayoutInflater.from(g.getContext()).inflate(R.layout.favorito, g, false)); }
        @Override public void onBindViewHolder(Fila f, int i) {
            Favoritos.Paseo p = l.get(i);
            f.titulo.setText(p.titulo);
            boolean bajo = p.antes > p.precio && p.precio > 0; String hoy = Reserva.plata(p.precio, "BRL");
            f.precio.setVisibility(p.precio > 0 ? View.VISIBLE : View.GONE); f.precio.setText(bajo ? getString(R.string.bajo_a, Reserva.plata(p.antes, "BRL"), hoy) : getString(R.string.desde, hoy)); f.precio.setTextColor(getColor(bajo ? R.color.ok : R.color.gris));
            Fotos.poner(f.foto, p.foto);
            f.itemView.setOnClickListener(v -> DetalleActivity.abrir(MainActivity.this, Sitio.url(MainActivity.this, Sitio.camino(Uri.parse(p.url)))));
            f.quitar.setOnClickListener(v -> {
                int lugar = f.getBindingAdapterPosition();
                if (lugar < 0) return;
                Favoritos.sacar(MainActivity.this, p.url); l.remove(lugar); notifyItemRemoved(lugar); vacio.setVisibility(l.isEmpty() ? View.VISIBLE : View.GONE);
                Snackbar.make(cuerpo, R.string.quitado, Snackbar.LENGTH_LONG).setAnchorView(nav).setAction(R.string.deshacer, x -> { Favoritos.poner(MainActivity.this, p, lugar); leer(); }).show();
            });
        }
    }

    // ---- Más
    private View hacerMas() {
        LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL);
        fila(c, R.drawable.ic_whatsapp, R.string.whatsapp, getString(R.string.whatsapp_txt), () -> Fuera.abrir(this, Uri.parse(wa)));
        ((ImageView) c.getChildAt(0).findViewById(R.id.icono)).setColorFilter(getColor(R.color.whatsapp));
        separar(c);
        pagina(c, R.drawable.ic_notas, R.string.notas, getString(R.string.idioma_actual).equals("Português") ? null : getString(R.string.notas_txt), "/blog/");
        pagina(c, R.drawable.ic_traslado, R.string.traslados, null, "/traslados/");
        fila(c, R.drawable.ic_lugar, R.string.donde, getString(R.string.direccion), () -> Fuera.abrir(this, Uri.parse("https://www.google.com/maps/search/?api=1&query=" + Uri.encode("Gasparotto Viajes, " + getString(R.string.direccion)))));
        separar(c);
        fila(c, R.drawable.ic_idioma, R.string.idioma, getString(R.string.idioma_actual), this::elegirIdioma);
        fila(c, R.drawable.ic_campana, R.string.avisos, getString(R.string.avisos_txt), this::ajustesAvisos);
        filaMoneda = fila(c, R.drawable.ic_moneda, R.string.moneda, " ", this::elegirMoneda); monedaTxt = filaMoneda.findViewById(R.id.texto); filaMoneda.setVisibility(View.GONE);
        fila(c, R.drawable.ic_compartir, R.string.indicar, null, () -> compartir(this, getString(R.string.indicar_txt) + " " + Sitio.url(this, "/")));
        pagina(c, R.drawable.ic_privacidad, R.string.privacidad, null, "/privacidade/");
        TextView v = new TextView(this); v.setText(getString(R.string.version, BuildConfig.VERSION_NAME)); v.setTextColor(getColor(R.color.gris)); v.setTextSize(13);
        int m = (int) (20 * getResources().getDisplayMetrics().density); v.setPadding(m, m, m, m); c.addView(v);
        ScrollView s = new ScrollView(this); s.addView(c); return s;
    }
    private void pagina(LinearLayout c, int icono, int t, String sub, String camino) { fila(c, icono, t, sub, () -> DetalleActivity.abrir(this, Sitio.url(this, camino))); }
    private View fila(LinearLayout c, int icono, int t, String sub, Runnable r) {
        View f = LayoutInflater.from(this).inflate(R.layout.fila, c, false);
        ((ImageView) f.findViewById(R.id.icono)).setImageResource(icono);
        ((TextView) f.findViewById(R.id.titulo)).setText(t);
        TextView s = f.findViewById(R.id.texto); if (sub != null) { s.setText(sub); s.setVisibility(View.VISIBLE); }
        f.setOnClickListener(v -> r.run()); c.addView(f); return f;
    }
    private void separar(LinearLayout c) { View v = new View(this); v.setBackgroundColor(getColor(R.color.niebla)); c.addView(v, new LinearLayout.LayoutParams(-1, (int) (8 * getResources().getDisplayMetrics().density))); }

    /** La pantalla de notificaciones del celular, con un interruptor para cada tipo de aviso. */
    private void ajustesAvisos() {
        Avisos.canales(this);
        Intent i = Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()) : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
        startActivity(i);
    }

    private void elegirIdioma() {
        String ahora = getString(R.string.idioma_actual); int n = 0;
        for (int i = 0; i < 3; i++) if (IDIOMAS_TXT[i].equals(ahora)) n = i;
        int antes = n;
        new MaterialAlertDialogBuilder(this).setTitle(R.string.idioma).setSingleChoiceItems(IDIOMAS_TXT, n, (d, i) -> {
            d.dismiss();
            if (i == antes) return;
            irA(Sitio.INICIO, null);
            AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(IDIOMAS[i])); // vuelve a armar la app en ese idioma
        }).show();
    }

    /** La moneda la maneja la web (assets/moneda.js): si está apagada en el panel, la opción no aparece. */
    private void leerMoneda() {
        PaginaWeb p = paginas[Sitio.INICIO];
        if (p != null) p.web.evaluateJavascript("(function(){var x=window.__GVFX;return x?[localStorage.getItem('gv_cur')||x.cur]:[]})()", r -> {
            try {
                JSONArray j = new JSONArray(r); filaMoneda.setVisibility(j.length() > 0 ? View.VISIBLE : View.GONE);
                for (int i = 0; i < 3 && j.length() > 0; i++) if (MONEDAS[i].equals(j.getString(0))) { monedaTxt.setText(MONEDAS_TXT[i]); monedaTxt.setTag(i); }
            } catch (JSONException | NullPointerException e) { filaMoneda.setVisibility(View.GONE); }
        });
    }
    private void elegirMoneda() {
        int n = monedaTxt.getTag() == null ? 0 : (int) monedaTxt.getTag();
        new MaterialAlertDialogBuilder(this).setTitle(R.string.moneda).setSingleChoiceItems(MONEDAS_TXT, n, (d, i) -> {
            d.dismiss();
            paginas[Sitio.INICIO].web.evaluateJavascript("localStorage.setItem('gv_cur','" + MONEDAS[i] + "')", r -> { for (PaginaWeb p : paginas) if (p != null) p.recargar(); });
            monedaTxt.setText(MONEDAS_TXT[i]); monedaTxt.setTag(i);
        }).show();
    }

    static void compartir(AppCompatActivity a, String texto) { a.startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto), null)); }
}
