package com.gasparottoviajes.app;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Paseos guardados con el corazón. Quedan solo en este celular. El precio no se muestra (el que vale es el de la página): sirve para avisar si baja. */
final class Favoritos {
    static final class Paseo {
        final String url, titulo, foto; final double precio;
        Paseo(String url, String titulo, String foto, double precio) { this.url = url; this.titulo = titulo; this.foto = foto; this.precio = precio; }
    }
    private static final int TOPE = 100;

    private Favoritos() {}

    private static SharedPreferences caja(Context c) { return c.getSharedPreferences("favoritos", Context.MODE_PRIVATE); }
    /** El mismo paseo en otro idioma cuenta como el mismo. */
    private static String clave(String url) { return Sitio.camino(android.net.Uri.parse(url)); }

    static synchronized List<Paseo> todos(Context c) {
        List<Paseo> l = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(caja(c).getString("lista", "[]"));
            for (int i = 0; i < a.length(); i++) { JSONObject o = a.getJSONObject(i); l.add(new Paseo(o.getString("url"), o.getString("titulo"), o.optString("foto"), o.optDouble("precio", 0))); }
        } catch (JSONException e) { l.clear(); }
        return l;
    }

    private static void guardar(Context c, List<Paseo> l) {
        JSONArray a = new JSONArray();
        try { for (Paseo p : l) a.put(new JSONObject().put("url", p.url).put("titulo", p.titulo).put("foto", p.foto).put("precio", p.precio)); } catch (JSONException e) { return; }
        caja(c).edit().putString("lista", a.toString()).apply();
    }

    static boolean esta(Context c, String url) { for (Paseo p : todos(c)) if (clave(p.url).equals(clave(url))) return true; return false; }

    static synchronized void poner(Context c, Paseo p, int lugar) {
        List<Paseo> l = todos(c);
        l.removeIf(x -> clave(x.url).equals(clave(p.url)));
        l.add(Math.min(Math.max(lugar, 0), l.size()), p);
        while (l.size() > TOPE) l.remove(l.size() - 1);
        guardar(c, l);
        Avisos.precios(c, true);
    }

    static synchronized void sacar(Context c, String url) { List<Paseo> l = todos(c); if (l.removeIf(x -> clave(x.url).equals(clave(url)))) guardar(c, l); if (l.isEmpty()) Avisos.precios(c, false); }

    static synchronized void precio(Context c, String url, double v) {
        List<Paseo> l = todos(c);
        for (int i = 0; i < l.size(); i++) { Paseo p = l.get(i); if (p.url.equals(url)) l.set(i, new Paseo(p.url, p.titulo, p.foto, v)); }
        guardar(c, l);
    }
}
