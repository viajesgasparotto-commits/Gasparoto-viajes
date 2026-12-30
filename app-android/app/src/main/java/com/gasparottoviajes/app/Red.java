package com.gasparottoviajes.app;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Consultas cortas a la propia web, fuera de la pantalla: estado de una reserva y precio de un favorito. */
final class Red {
    private Red() {}

    static String leer(String url) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        try {
            h.setConnectTimeout(10000); h.setReadTimeout(15000); h.setInstanceFollowRedirects(false);
            h.setRequestProperty("User-Agent", "GasparottoApp/" + BuildConfig.VERSION_NAME + " (Android)");
            if (h.getResponseCode() != 200) throw new IOException("respondió " + h.getResponseCode());
            try (InputStream in = h.getInputStream()) {
                ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] t = new byte[16384]; int n;
                while ((n = in.read(t)) > 0) { b.write(t, 0, n); if (b.size() > 3 * 1024 * 1024) throw new IOException("página demasiado grande"); }
                return b.toString("UTF-8");
            }
        } finally { h.disconnect(); }
    }

    /** Precio en reales que la página le informa a Google (el mismo dato que lee assets/app.js), o 0. */
    static double precio(String html) {
        String abre = "<script type=\"application/ld+json\">";
        for (int i = html.indexOf(abre); i >= 0; i = html.indexOf(abre, i + 1)) {
            int f = html.indexOf("</script>", i);
            if (f < 0) break;
            try { double p = precio(new JSONObject(html.substring(i + abre.length(), f))); if (p > 0) return p; } catch (JSONException e) { /* otro dato */ }
        }
        return 0;
    }
    private static double precio(JSONObject j) {
        JSONObject o = j.optJSONObject("offers");
        if (o != null && "BRL".equals(o.optString("priceCurrency"))) return o.optDouble("lowPrice", o.optDouble("price", 0));
        JSONArray g = j.optJSONArray("@graph");
        for (int i = 0; g != null && i < g.length(); i++) { JSONObject x = g.optJSONObject(i); double p = x == null ? 0 : precio(x); if (p > 0) return p; }
        return 0;
    }
}
