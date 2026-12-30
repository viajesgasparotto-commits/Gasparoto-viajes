package com.gasparottoviajes.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import com.google.android.material.snackbar.Snackbar;

/** Un paseo, una nota o cualquier otra página: entra desde la derecha, con volver, favorito y compartir. */
public class DetalleActivity extends AppCompatActivity implements PaginaWeb.Casa {
    private static final int TOPE = 6; // páginas una encima de la otra; después se sigue en la misma para no gastar memoria
    private static int abiertas;
    private static long ultima;

    private PaginaWeb pagina;
    private View barra, raya;
    private TextView titulo;
    private ImageButton corazon;
    private String url, foto = "";
    private float dp;
    private double precio;
    private final ActivityResultLauncher<String> permiso = registerForActivityResult(new ActivityResultContracts.RequestPermission(), si -> {});

    static void abrir(Activity a, String url) {
        long t = SystemClock.uptimeMillis();
        if (t - ultima < 450) return; // doble toque
        ultima = t;
        a.startActivity(new Intent(a, DetalleActivity.class).putExtra("url", url));
        a.overridePendingTransition(R.anim.entra, R.anim.queda);
    }

    @Override protected void onCreate(Bundle b) {
        Pantalla.preparar(this);
        super.onCreate(b);
        abiertas++;
        setContentView(R.layout.detalle);
        dp = getResources().getDisplayMetrics().density;
        url = getIntent().getStringExtra("url");
        barra = findViewById(R.id.barra); raya = findViewById(R.id.raya); titulo = findViewById(R.id.titulo); corazon = findViewById(R.id.favorito);
        FrameLayout cuerpo = findViewById(R.id.cuerpo);
        View raiz = findViewById(R.id.raiz);
        Pantalla.bordes(raiz, (arriba, abajo, teclado) -> { raiz.setPadding(raiz.getPaddingLeft(), arriba, raiz.getPaddingRight(), raiz.getPaddingBottom()); cuerpo.setPadding(0, 0, 0, abajo); });
        pagina = new PaginaWeb(this, this, true, false);
        cuerpo.addView(pagina, new FrameLayout.LayoutParams(-1, -1));
        findViewById(R.id.volver).setOnClickListener(v -> finish());
        findViewById(R.id.compartir).setOnClickListener(v -> MainActivity.compartir(this, (titulo.getText().length() > 0 ? titulo.getText() + "\n" : "") + limpia()));
        corazon.setOnClickListener(v -> favorito());
        pintar();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { if (!pagina.atras()) finish(); } // primero cierra la ventana de reserva o la foto grande
        });
        pagina.abrir(url);
    }

    @Override protected void onStart() { super.onStart(); Avisos.enPantalla++; }
    @Override protected void onStop() { super.onStop(); Avisos.enPantalla--; }
    @Override protected void onResume() { super.onResume(); pintar(); }
    @Override protected void onDestroy() { abiertas--; pagina.cerrar(); super.onDestroy(); }
    @Override public void finish() { super.finish(); overridePendingTransition(R.anim.vuelve, R.anim.sale); }

    /** Dirección para compartir: sin lo que agrega la web, salvo el voucher, que sin sus datos no abre. */
    private String limpia() { if (Sitio.camino(Uri.parse(pagina.direccion())).startsWith("/api/")) return pagina.direccion(); return Uri.parse(pagina.direccion()).buildUpon().fragment(null).clearQuery().build().toString(); }

    private void pintar() {
        boolean si = Favoritos.esta(this, url);
        corazon.setVisibility(Sitio.paseo(Uri.parse(url)) ? View.VISIBLE : View.GONE);
        corazon.setImageResource(si ? R.drawable.ic_favorito_lleno : R.drawable.ic_favorito);
        corazon.setColorFilter(getColor(si ? R.color.corazon : R.color.tinta));
        corazon.setContentDescription(getString(si ? R.string.quitar : R.string.guardar));
    }

    private void favorito() {
        corazon.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
        boolean estaba = Favoritos.esta(this, url);
        if (estaba) Favoritos.sacar(this, url);
        else { Favoritos.poner(this, new Favoritos.Paseo(limpia(), titulo.getText().toString(), foto, precio), 0); if (!foto.isEmpty()) Fotos.bajar(this, foto); }
        pintar();
        corazon.setScaleX(.7f); corazon.setScaleY(.7f); corazon.animate().scaleX(1).scaleY(1).setDuration(220).setInterpolator(new android.view.animation.OvershootInterpolator(3));
        Snackbar s = Snackbar.make(findViewById(R.id.raiz), estaba ? R.string.quitado : R.string.guardado, Snackbar.LENGTH_SHORT);
        if (!estaba) s.setAction(R.string.ver, v -> seccion(null, Sitio.FAVORITOS));
        s.getView().setTranslationY(-84 * dp); // por encima de la barra "Reservar"
        s.show();
        if (!estaba) Avisos.permiso(this, permiso);
    }

    private static boolean indice(String c) { return c.equals("/blog/") || c.startsWith("/blog/categoria/") || c.startsWith("/blog/buscar/"); }

    private void seccion(Uri u, int s) {
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("seccion", s);
        if (u != null) i.setData(u);
        startActivity(i); finish();
    }

    @Override public boolean enlace(PaginaWeb p, Uri u) {
        int s = Sitio.seccion(u);
        if (s >= 0) { seccion(u, s); return true; }
        String va = Sitio.camino(u), esta = Sitio.camino(Uri.parse(pagina.direccion()));
        if (va.equals(esta) || abiertas >= TOPE || (indice(va) && indice(esta))) return false; // buscador y categorías del blog: en la misma pantalla
        abrir(this, u.toString());
        return true;
    }
    @Override public void pagada(PaginaWeb p) { Avisos.permiso(this, permiso); }
    @Override public void datos(PaginaWeb p, String u, String t, String f, double pr, String w) { url = u; foto = f; precio = pr; titulo.setText(t); pintar(); }
    @Override public void ventana(PaginaWeb p, boolean abierta) { barra.setVisibility(abierta ? View.GONE : View.VISIBLE); raya.setVisibility(barra.getVisibility()); }
    @Override public void bajada(PaginaWeb p, int y) {
        // El nombre pasa a la barra cuando el título de la página ya no se ve.
        float desde = (Sitio.paseo(Uri.parse(url)) ? 260 : 130) * dp, x = Math.max(0, Math.min(1, (y - desde) / (40 * dp)));
        titulo.setAlpha(x); raya.setAlpha(Math.min(1, y / (24 * dp)));
    }
}
