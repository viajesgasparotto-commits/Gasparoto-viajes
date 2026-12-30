package com.gasparottoviajes.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import androidx.activity.result.ActivityResultLauncher;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import java.io.IOException;
import java.util.Calendar;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Notificaciones. Las de reservas, viaje y precios las arma el propio celular con lo que el cliente hizo en la app. Las novedades las escribe
 * el dueño en el panel de la web: la app pregunta cada media hora (/api/app) y no manda ningún dato del celular ni de la persona.
 */
final class Avisos {
    private static final String RESERVAS = "reservas", VIAJE = "viaje", PRECIOS = "precios", NOVEDADES = "novedades";
    private static final long MIN = 60000, HORA = 60 * MIN, DIA = 24 * HORA;
    static int enPantalla; // pantallas de la app a la vista

    private Avisos() {}

    static void canales(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager m = c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel(RESERVAS, c.getString(R.string.canal_reservas), NotificationManager.IMPORTANCE_HIGH));
        m.createNotificationChannel(new NotificationChannel(VIAJE, c.getString(R.string.canal_viaje), NotificationManager.IMPORTANCE_DEFAULT));
        m.createNotificationChannel(new NotificationChannel(PRECIOS, c.getString(R.string.canal_precios), NotificationManager.IMPORTANCE_DEFAULT));
        m.createNotificationChannel(new NotificationChannel(NOVEDADES, c.getString(R.string.canal_novedades), NotificationManager.IMPORTANCE_DEFAULT));
    }

    /** Cuenta las veces que se abrió la app. */
    static void abrio(Context c) { SharedPreferences p = c.getSharedPreferences("avisos", Context.MODE_PRIVATE); int n = p.getInt("veces", 0); if (n < 9) p.edit().putInt("veces", n + 1).apply(); }
    /** Desde la segunda vez, y una sola vez: se explica para qué son los avisos y recién si dice que sí aparece el permiso de Android. Si dice que no, queda para cuando reserve o guarde un favorito. */
    static void ofrecer(Activity a, ActivityResultLauncher<String> pedir, int vez) {
        SharedPreferences p = a.getSharedPreferences("avisos", Context.MODE_PRIVATE);
        if (puede(a) || p.getInt("veces", 0) < 2 || p.getBoolean("ofrecido", false) || p.getBoolean("pedido", false)) return;
        if (!a.hasWindowFocus()) { if (vez < 5) a.getWindow().getDecorView().postDelayed(() -> { if (!a.isDestroyed()) ofrecer(a, pedir, vez + 1); }, 3000); return; } // hay otra cosa adelante
        p.edit().putBoolean("ofrecido", true).apply();
        new MaterialAlertDialogBuilder(a).setIcon(R.drawable.ic_aviso).setTitle(R.string.ofrecer).setMessage(R.string.ofrecer_txt).setNegativeButton(R.string.ahora_no, null).setPositiveButton(R.string.activar, (x, n) -> permiso(a, pedir)).show();
    }
    /** Pide permiso una sola vez y cuando tiene sentido: al pagar una reserva, guardar un favorito o poner la fecha del viaje. */
    static void permiso(Context c, ActivityResultLauncher<String> pedir) {
        SharedPreferences p = c.getSharedPreferences("avisos", Context.MODE_PRIVATE);
        if (Build.VERSION.SDK_INT < 33 || p.getBoolean("pedido", false) || puede(c)) return;
        p.edit().putBoolean("pedido", true).apply();
        pedir.launch(Manifest.permission.POST_NOTIFICATIONS);
    }
    private static boolean puede(Context c) { return Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED; }

    /** Cuenta que se tocó una novedad, para que el dueño vea en el panel cuáles funcionan. */
    static void abierta(int novedad) { new Thread(() -> Red.mandar(BuildConfig.WEB + "/api/app", "{\"abierta\":" + novedad + "}")).start(); }

    private static void mostrar(Context c, String canal, int id, String titulo, String texto, String url, int seccion) { mostrar(c, canal, id, titulo, texto, url, seccion, 0); }
    @SuppressLint("MissingPermission")
    private static void mostrar(Context c, String canal, int id, String titulo, String texto, String url, int seccion, int novedad) {
        if (!puede(c)) return;
        canales(c);
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("seccion", seccion);
        if (url != null) i.setData(Uri.parse(url));
        if (seccion < 0) i.putExtra("resena", true);
        if (novedad > 0) i.putExtra("novedad", novedad);
        PendingIntent t = PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        // Cada una con su grupo: si Android las junta, tocar el montón abre la portada en vez de la reserva o el paseo.
        NotificationManagerCompat.from(c).notify(id, new NotificationCompat.Builder(c, canal).setSmallIcon(R.drawable.ic_aviso).setColor(c.getColor(R.color.marca)).setContentTitle(titulo).setContentText(texto)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(texto)).setPriority(canal.equals(RESERVAS) ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT).setAutoCancel(true).setGroup("a" + id).setContentIntent(t).build());
    }

    // ---- Cuándo
    private static void programar(Context c, String nombre, String tipo, int id, long espera, boolean red) {
        if (espera < 0) return;
        WorkManager.getInstance(c).enqueueUniqueWork(nombre, ExistingWorkPolicy.REPLACE, new OneTimeWorkRequest.Builder(Trabajo.class).setInitialDelay(espera, TimeUnit.MILLISECONDS)
            .setInputData(new Data.Builder().putString("tipo", tipo).putInt("id", id).build()).setConstraints(new Constraints.Builder().setRequiredNetworkType(red ? NetworkType.CONNECTED : NetworkType.NOT_REQUIRED).build()).build());
    }

    /** Recién reservó: se mira un par de veces si entró el pago, por si cerró la app para pagar en el banco. */
    static void esperarPago(Context c, int id) {
        long[] m = BuildConfig.APURADA ? new long[]{10000, 25000, 45000} : new long[]{2 * MIN, 6 * MIN, 15 * MIN, 30 * MIN};
        for (int i = 0; i < m.length; i++) programar(c, "pago-" + id + "-" + i, "pago", id, m[i], true);
    }
    /** Reserva pagada: aviso la tarde anterior y, si hay horario, tres horas antes. */
    static void recordar(Context c, Reserva r) {
        long ahora = System.currentTimeMillis(), t = r.cuando(9, 0);
        if (t <= ahora) return;
        Calendar v = Calendar.getInstance(java.util.TimeZone.getTimeZone("America/Argentina/Buenos_Aires")); v.setTimeInMillis(t); v.add(Calendar.DATE, -1); v.set(Calendar.HOUR_OF_DAY, 18); v.set(Calendar.MINUTE, 0);
        programar(c, "manana-" + r.id(), "manana", r.id(), BuildConfig.APURADA ? 5000 : v.getTimeInMillis() - ahora, false);
        Context x = c.getApplicationContext(); new Thread(() -> Reserva.guardarVoucher(x, r)).start();
        v.add(Calendar.DATE, 2); v.set(Calendar.HOUR_OF_DAY, 11);
        programar(c, "resena-" + r.id(), "resena", r.id(), v.getTimeInMillis() - ahora, false);
        if (r.conHora()) programar(c, "hoy-" + r.id(), "hoy", r.id(), t - 3 * HORA - ahora, false);
    }
    /** Entró el pago y la app no está a la vista (por ejemplo, está en la app del banco). */
    static void pagada(Context c, Reserva r) { mostrar(c, RESERVAS, r.id(), c.getString(R.string.av_pago), c.getString(R.string.av_pago_txt, r.titulo()), null, Sitio.VIAJE); }
    static void olvidar(Context c, int id) {
        WorkManager w = WorkManager.getInstance(c); w.cancelUniqueWork("manana-" + id); w.cancelUniqueWork("hoy-" + id); w.cancelUniqueWork("resena-" + id);
        for (int i = 0; i < 4; i++) w.cancelUniqueWork("pago-" + id + "-" + i);
        NotificationManagerCompat.from(c).cancel(id);
    }
    /** Fecha del viaje (medianoche de ese día en la hora del celular), o 0 para borrarla. */
    static void viaje(Context c, long dia) {
        WorkManager.getInstance(c).cancelUniqueWork("semana"); WorkManager.getInstance(c).cancelUniqueWork("vispera");
        if (dia == 0) return;
        long ahora = System.currentTimeMillis();
        programar(c, "semana", "semana", 0, dia - 7 * DIA + 10 * HORA - ahora, false);
        programar(c, "vispera", "vispera", 0, dia - DIA + 10 * HORA - ahora, false);
    }
    // ---- Novedades del panel
    static void novedades(Context c) {
        WorkManager w = WorkManager.getInstance(c); Constraints red = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build(); Data d = new Data.Builder().putString("tipo", "novedades").build();
        w.enqueueUniquePeriodicWork("novedades", ExistingPeriodicWorkPolicy.KEEP, new PeriodicWorkRequest.Builder(Trabajo.class, 30, TimeUnit.MINUTES).setInputData(d).setConstraints(red).build());
        programar(c, "novedades-ya", "novedades", 0, BuildConfig.APURADA ? 15000 : 3000, true); // y también al abrir la app
    }

    // ---- Reserva por la mitad: un solo aviso, a las tres horas y nunca de noche; el mismo paseo no se repite en una semana
    static void dejada(Context c, String url, String titulo, String fecha) {
        if (!Sitio.propia(Uri.parse(url)) || titulo.isEmpty()) return;
        SharedPreferences p = c.getSharedPreferences("avisos", Context.MODE_PRIVATE); long ahora = System.currentTimeMillis();
        if (url.equals(p.getString("dejada_url", "")) && ahora - p.getLong("dejada_aviso", 0) < 7 * DIA) return;
        p.edit().putString("dejada_url", url).putString("dejada_titulo", titulo).apply();
        Calendar t = Calendar.getInstance(); t.setTimeInMillis(ahora + 3 * HORA); int h = t.get(Calendar.HOUR_OF_DAY);
        if (h >= 21) t.add(Calendar.DATE, 1);
        if (h >= 21 || h < 10) { t.set(Calendar.HOUR_OF_DAY, 10); t.set(Calendar.MINUTE, 0); }
        programar(c, "dejada", "dejada", 0, BuildConfig.APURADA ? 30000 : t.getTimeInMillis() - ahora, false);
    }
    static void termino(Context c) { WorkManager.getInstance(c).cancelUniqueWork("dejada"); }

    /** Enlace para opinar en Google: el mismo que muestra la web. */
    static void guardarResena(Context c, String url) { if (url.startsWith("https://search.google.com/local/writereview?")) c.getSharedPreferences("avisos", Context.MODE_PRIVATE).edit().putString("resena", url).apply(); }
    static String resena(Context c) { return c.getSharedPreferences("avisos", Context.MODE_PRIVATE).getString("resena", null); }

    static void precios(Context c, boolean hay) {
        WorkManager w = WorkManager.getInstance(c);
        if (!hay) { w.cancelUniqueWork("precios"); return; }
        if (BuildConfig.APURADA) programar(c, "precios-ya", "precios", 0, 20000, true);
        w.enqueueUniquePeriodicWork("precios", ExistingPeriodicWorkPolicy.KEEP, new PeriodicWorkRequest.Builder(Trabajo.class, 24, TimeUnit.HOURS).setInitialDelay(BuildConfig.APURADA ? 0 : 20, TimeUnit.HOURS)
            .setInputData(new Data.Builder().putString("tipo", "precios").build()).setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build());
    }

    // ---- Qué
    public static final class Trabajo extends Worker {
        public Trabajo(@NonNull Context c, @NonNull WorkerParameters p) { super(c, p); }

        @NonNull @Override public Result doWork() {
            Context c = ContextCompat.getContextForLanguage(getApplicationContext());
            String tipo = String.valueOf(getInputData().getString("tipo")); int id = getInputData().getInt("id", 0);
            switch (tipo) {
                case "semana": mostrar(c, VIAJE, 900001, c.getString(R.string.av_semana), c.getString(R.string.av_semana_txt), null, Sitio.FAVORITOS); break;
                case "vispera": mostrar(c, VIAJE, 900002, c.getString(R.string.av_vispera), c.getString(R.string.av_vispera_txt), null, Sitio.VIAJE); break;
                case "precios": revisarPrecios(c); break;
                case "novedades": buscarNovedades(c); break;
                case "dejada": {
                    SharedPreferences p = c.getSharedPreferences("avisos", Context.MODE_PRIVATE);
                    if (enPantalla > 0) break;
                    p.edit().putLong("dejada_aviso", System.currentTimeMillis()).apply();
                    mostrar(c, VIAJE, 900003, c.getString(R.string.av_dejada), c.getString(R.string.av_dejada_txt, p.getString("dejada_titulo", "")), p.getString("dejada_url", null), Sitio.INICIO); break;
                }
                default: reserva(c, tipo, id);
            }
            return Result.success();
        }

        private static void reserva(Context c, String tipo, int id) {
            Reserva r = Reserva.una(c, id);
            if (r == null) return;
            String e = r.estado();
            if (!e.equals(Reserva.PAGADA)) try { e = Reserva.consultar(c, r); } catch (IOException x) { return; }
            if (!e.equals(Reserva.PAGADA)) return;
            if (tipo.equals("pago")) {
                if (r.estado().equals(Reserva.PAGADA)) return; // ya se había enterado en la pantalla
                recordar(c, r);
                if (enPantalla <= 0) pagada(c, r);
                return;
            }
            if (tipo.equals("resena")) { if (resena(c) != null) mostrar(c, VIAJE, id, c.getString(R.string.av_resena, r.titulo()), c.getString(R.string.av_resena_txt), null, -1); return; }
            mostrar(c, RESERVAS, id, c.getString(tipo.equals("hoy") ? R.string.av_hoy : R.string.av_manana, r.titulo()), r.conHora() ? c.getString(R.string.av_hora, r.hora()) : c.getString(R.string.av_sin_hora), null, Sitio.VIAJE);
        }

        private static void buscarNovedades(Context c) {
            SharedPreferences p = c.getSharedPreferences("avisos", Context.MODE_PRIVATE);
            Calendar t = Calendar.getInstance(); int h = t.get(Calendar.HOUR_OF_DAY); String hoy = t.get(Calendar.YEAR) + "-" + t.get(Calendar.DAY_OF_YEAR);
            if ((h < 9 || h >= 21) && !BuildConfig.APURADA) return; // de noche no: queda para la mañana
            try {
                boolean primera = !hoy.equals(p.getString("uso", "")) && !BuildConfig.BUILD_TYPE.equals("prueba"); // el teléfono simulado no cuenta como cliente
                JSONArray l = new JSONObject(Red.leer(BuildConfig.WEB + "/api/app" + (primera ? "?hoy=1" : ""))).optJSONArray("avisos");
                if (primera) p.edit().putString("uso", hoy).apply();
                int visto = p.getInt("novedad", -1), ultimo = Math.max(visto, 0); String ruta = c.getString(R.string.ruta), idioma = ruta.isEmpty() ? "pt" : ruta.substring(1);
                for (int i = 0; l != null && i < l.length(); i++) {
                    JSONObject a = l.getJSONObject(i); int id = a.getInt("id"); ultimo = Math.max(ultimo, id);
                    // Al instalar la app no salen las que ya estaban dando vueltas; después, cada una se muestra una sola vez.
                    if (visto < 0 || id <= visto) continue;
                    JSONArray x = a.getJSONArray(idioma); String camino = a.optString("camino");
                    mostrar(c, NOVEDADES, 700000 + id, x.getString(0), x.getString(1), camino.startsWith("/") ? Sitio.url(c, camino) : null, Sitio.INICIO, id);
                }
                if (visto < 0 || puede(c)) p.edit().putInt("novedad", ultimo).apply(); // sin permiso no se vio nada: si lo da más tarde, todavía le llega
            } catch (IOException | JSONException e) { /* sin red o la web no contestó: se prueba en la próxima vuelta */ }
        }

        private static void revisarPrecios(Context c) {
            int n = 0;
            for (Favoritos.Paseo p : Favoritos.todos(c)) {
                if (++n > 15) return;
                double hoy; try { hoy = Red.precio(Red.leer(p.url)); } catch (IOException e) { continue; }
                if (hoy <= 0 || hoy == p.precio) continue;
                Favoritos.precio(c, p.url, hoy);
                if (p.precio > 0 && hoy < p.precio - .5) mostrar(c, PRECIOS, 800000 + Math.abs(p.url.hashCode() % 90000), c.getString(R.string.av_precio, p.titulo), c.getString(R.string.av_precio_txt, Reserva.plata(p.precio, "BRL"), Reserva.plata(hoy, "BRL")), p.url, Sitio.FAVORITOS);
            }
        }
    }
}
