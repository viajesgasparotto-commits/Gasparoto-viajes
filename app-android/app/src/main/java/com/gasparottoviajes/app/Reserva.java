package com.gasparottoviajes.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import java.io.DataInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.text.DateFormat;
import java.text.NumberFormat;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Una reserva hecha en la app. Queda solo en este celular; el estado real siempre lo dice la web. */
final class Reserva {
    static final String PENDIENTE = "pendiente", PAGADA = "pagada", VENCIDA = "vencida", CANCELADA = "cancelada";
    private static final TimeZone BUENOS_AIRES = TimeZone.getTimeZone("America/Argentina/Buenos_Aires");
    private final JSONObject j;

    Reserva(JSONObject j) { this.j = j; }

    int id() { return j.optInt("id"); }
    String token() { return j.optString("token"); }
    String url() { return j.optString("url"); }
    String titulo() { return j.optString("titulo"); }
    String hora() { return j.optString("hora"); }
    int personas() { return j.optInt("personas"); }
    String estado() { String e = j.optString("estado", PENDIENTE); return e.equals(PENDIENTE) && j.optLong("vence") > 0 && System.currentTimeMillis() > j.optLong("vence") + 60000 ? VENCIDA : e; }
    String voucher() { return BuildConfig.WEB + "/api/book/voucher?id=" + id() + "&token=" + Uri.encode(token()); }
    boolean paso() { long t = cuando(23, 59); return t > 0 && t < System.currentTimeMillis(); }

    /** Momento del paseo en hora de Buenos Aires; sin horario usa el que se pasa. 0 si no hay fecha. */
    long cuando(int horaSi, int minSi) {
        String h = hora().matches("\\d{1,2}:\\d{2}") ? hora() : String.format(Locale.ROOT, "%02d:%02d", horaSi, minSi);
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.ROOT); f.setTimeZone(BUENOS_AIRES);
        try { Date d = f.parse(j.optString("fecha") + " " + h); return d == null ? 0 : d.getTime(); } catch (ParseException e) { return 0; }
    }
    boolean conHora() { return hora().matches("\\d{1,2}:\\d{2}"); }
    String fechaLarga(Context c) {
        long t = cuando(12, 0); if (t == 0) return "";
        DateFormat f = DateFormat.getDateInstance(DateFormat.FULL, c.getResources().getConfiguration().getLocales().get(0)); f.setTimeZone(BUENOS_AIRES);
        String s = f.format(new Date(t)); return s.substring(0, 1).toUpperCase() + s.substring(1) + (conHora() ? " · " + hora() : "");
    }
    String totalTxt() { double t = j.optDouble("total", 0); return t <= 0 ? "" : plata(t, j.optString("moneda", "BRL")); }

    static String plata(double v, String moneda) {
        NumberFormat n = NumberFormat.getNumberInstance(new Locale("pt", "BR")); boolean entero = v == Math.rint(v);
        n.setMinimumFractionDigits(entero ? 0 : 2); n.setMaximumFractionDigits(entero ? 0 : 2);
        return (moneda.equals("ARS") ? "$ " : moneda.equals("USD") ? "US$ " : "R$ ") + n.format(v);
    }

    // ---- Lo guardado en el celular
    private static SharedPreferences caja(Context c) { return c.getSharedPreferences("reservas", Context.MODE_PRIVATE); }
    /** Primero las que vienen, de la más cercana a la más lejana; después las que ya pasaron. */
    static synchronized List<Reserva> todas(Context c) {
        List<Reserva> l = new ArrayList<>();
        try { JSONArray a = new JSONArray(caja(c).getString("lista", "[]")); for (int i = 0; i < a.length(); i++) l.add(new Reserva(a.getJSONObject(i))); } catch (JSONException e) { l.clear(); }
        Collections.sort(l, (x, y) -> x.paso() != y.paso() ? (x.paso() ? 1 : -1) : x.paso() ? Long.compare(y.cuando(0, 0), x.cuando(0, 0)) : Long.compare(x.cuando(0, 0), y.cuando(0, 0)));
        return l;
    }
    static Reserva una(Context c, int id) { for (Reserva r : todas(c)) if (r.id() == id) return r; return null; }
    private static void escribir(Context c, List<Reserva> l) { JSONArray a = new JSONArray(); for (Reserva r : l) a.put(r.j); caja(c).edit().putString("lista", a.toString()).apply(); }

    static synchronized Reserva nueva(Context c, JSONObject m) {
        JSONObject j = new JSONObject();
        try {
            for (String k : new String[]{"id", "token", "url", "titulo", "fecha", "hora", "personas", "total", "moneda"}) j.put(k, m.opt(k));
            j.put("estado", PENDIENTE); int s = m.optInt("segundos"); j.put("vence", s > 0 ? System.currentTimeMillis() + s * 1000L : 0);
        } catch (JSONException e) { return null; }
        Reserva r = new Reserva(j); List<Reserva> l = todas(c); l.removeIf(x -> x.id() == r.id()); l.add(r); escribir(c, l); return r;
    }
    /** true si cambió. */
    static synchronized boolean estado(Context c, int id, String v) {
        List<Reserva> l = todas(c);
        for (Reserva r : l) if (r.id() == id && !r.j.optString("estado").equals(v)) { try { r.j.put("estado", v); } catch (JSONException e) { return false; } escribir(c, l); return true; }
        return false;
    }
    private static File archivo(Context c, int id) { return new File(c.getFilesDir(), "voucher-" + id + ".html"); }
    /** Guarda el voucher para mostrarlo sin conexión. No llamar desde la pantalla. */
    static void guardarVoucher(Context c, Reserva r) {
        try (FileOutputStream f = new FileOutputStream(archivo(c, r.id()))) { f.write(Red.leer(r.voucher()).getBytes("UTF-8")); } catch (IOException e) { archivo(c, r.id()).delete(); }
    }
    static String voucherGuardado(Context c, Uri u) {
        if (!"/api/book/voucher".equals(u.getPath())) return null;
        try {
            Reserva r = una(c, Integer.parseInt(String.valueOf(u.getQueryParameter("id"))));
            if (r == null || !r.token().equals(u.getQueryParameter("token")) || archivo(c, r.id()).length() == 0) return null;
            byte[] b = new byte[(int) archivo(c, r.id()).length()];
            try (DataInputStream in = new DataInputStream(new FileInputStream(archivo(c, r.id())))) { in.readFully(b); }
            return new String(b, "UTF-8");
        } catch (NumberFormatException | IOException e) { return null; }
    }

    static synchronized void quitar(Context c, int id) { archivo(c, id).delete(); List<Reserva> l = todas(c); if (l.removeIf(x -> x.id() == id)) escribir(c, l); }

    /** Le pregunta a la web cómo está. No llamar desde la pantalla. */
    static String consultar(Context c, Reserva r) throws IOException {
        try {
            JSONObject e = new JSONObject(Red.leer(BuildConfig.WEB + "/api/book/status?id=" + r.id() + "&token=" + Uri.encode(r.token())));
            String v = e.optBoolean("paid") ? PAGADA : e.optString("status", r.estado());
            if (v.equals(PAGADA) || v.equals(VENCIDA) || v.equals(CANCELADA)) estado(c, r.id(), v);
            return v;
        } catch (JSONException x) { throw new IOException(x); }
    }
}
