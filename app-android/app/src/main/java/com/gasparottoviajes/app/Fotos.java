package com.gasparottoviajes.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import android.util.LruCache;
import android.widget.ImageView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Fotos de los favoritos: se bajan una vez y quedan en el celular, así se ven también sin conexión. */
final class Fotos {
    private static final ExecutorService HILOS = Executors.newFixedThreadPool(3);
    private static final Handler PANTALLA = new Handler(Looper.getMainLooper());
    private static final LruCache<String, Bitmap> MEMORIA = new LruCache<>(12);
    private static final int MAXIMO = 8 * 1024 * 1024;

    private Fotos() {}

    static void poner(ImageView v, String url) {
        v.setTag(url);
        Bitmap b = MEMORIA.get(url);
        v.setImageBitmap(b);
        if (b != null || !Sitio.propia(android.net.Uri.parse(url))) return;
        Context c = v.getContext().getApplicationContext();
        HILOS.execute(() -> {
            Bitmap n = leer(c, url);
            if (n == null) return;
            MEMORIA.put(url, n);
            PANTALLA.post(() -> { if (url.equals(v.getTag())) { v.setImageBitmap(n); v.setAlpha(0f); v.animate().alpha(1f).setDuration(180); } });
        });
    }

    static void bajar(Context c, String url) { Context x = c.getApplicationContext(); if (Sitio.propia(android.net.Uri.parse(url))) HILOS.execute(() -> archivo(x, url)); }

    private static Bitmap leer(Context c, String url) {
        File f = archivo(c, url);
        if (f == null) return null;
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getPath(), o);
        int ancho = c.getResources().getDisplayMetrics().widthPixels; o.inSampleSize = 1;
        while (o.outWidth / (o.inSampleSize * 2) >= ancho) o.inSampleSize *= 2;
        o.inJustDecodeBounds = false;
        return BitmapFactory.decodeFile(f.getPath(), o);
    }

    private static File archivo(Context c, String url) {
        File dir = new File(c.getFilesDir(), "fotos"), f = new File(dir, Integer.toHexString(url.hashCode()) + "_" + url.length());
        if (f.length() > 0) return f;
        if (!dir.isDirectory() && !dir.mkdirs()) return null;
        File t = new File(dir, f.getName() + "." + Thread.currentThread().getId());
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(url).openConnection();
            h.setConnectTimeout(10000); h.setReadTimeout(15000); h.setRequestProperty("Accept", "image/webp,image/jpeg,image/png");
            if (h.getResponseCode() != 200) return null;
            try (InputStream in = h.getInputStream(); FileOutputStream out = new FileOutputStream(t)) {
                byte[] b = new byte[16384]; int n, total = 0;
                while ((n = in.read(b)) > 0) { total += n; if (total > MAXIMO) throw new IOException("foto demasiado grande"); out.write(b, 0, n); }
            }
            return t.renameTo(f) ? f : null;
        } catch (IOException e) { return null; }
        finally { if (h != null) h.disconnect(); t.delete(); }
    }
}
