package com.gasparottoviajes.app;

import android.content.Context;
import android.net.Uri;

/** Direcciones de la web: cuáles son propias y a qué parte de la app corresponden. */
final class Sitio {
    static final int INICIO = 0, PASEOS = 1, TANGO = 2, FAVORITOS = 3, MAS = 4;
    private static final Uri WEB = Uri.parse(BuildConfig.WEB);

    private Sitio() {}

    static boolean propia(Uri u) {
        return u != null && WEB.getScheme().equalsIgnoreCase(u.getScheme()) && WEB.getHost().equalsIgnoreCase(u.getHost()) && WEB.getPort() == u.getPort();
    }

    /** Camino sin el idioma: /es/paquetes/ → /paquetes/ */
    static String camino(Uri u) {
        String p = u.getPath() == null || u.getPath().isEmpty() ? "/" : u.getPath();
        if (p.equals("/es") || p.equals("/en")) return "/";
        return p.startsWith("/es/") || p.startsWith("/en/") ? p.substring(3) : p;
    }

    /** Sección del menú de abajo, o -1 si es una página que se abre por encima. */
    static int seccion(Uri u) {
        String p = camino(u);
        if (p.equals("/")) return INICIO;
        if (p.equals("/paquetes/categoria/show-de-tango/")) return TANGO;
        if (p.equals("/paquetes/") || p.startsWith("/paquetes/categoria/") || p.equals("/servicios/")) return PASEOS;
        return -1;
    }

    /** Página de un paseo: /paquetes/<nombre>/ */
    static boolean paseo(Uri u) { return seccion(u) < 0 && camino(u).startsWith("/paquetes/"); }

    /** El blog y la privacidad tienen una sola dirección; el resto lleva el idioma adelante. */
    static String url(Context c, String camino) {
        boolean una = camino.startsWith("/blog/") || camino.startsWith("/privacidade/");
        return BuildConfig.WEB + (una ? "" : c.getString(R.string.ruta)) + camino;
    }

    static String raiz(Context c, int seccion) { return url(c, seccion == PASEOS ? "/paquetes/" : seccion == TANGO ? "/paquetes/categoria/show-de-tango/" : "/"); }
}
