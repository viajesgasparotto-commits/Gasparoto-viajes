package com.gasparottoviajes.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.CalendarContract;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;

/** Lo que no es de la web propia: WhatsApp y redes van a su app; Mercado Pago y el resto, al navegador del celular (nunca dentro de la app). */
final class Fuera {
    private static final String[] CON_APP = {"wa.me", "whatsapp.com", "instagram.com", "facebook.com", "tiktok.com", "youtube.com", "youtu.be", "maps.app.goo.gl", "goo.gl", "maps.google.com"};

    private Fuera() {}

    static void abrir(Activity a, Uri u) {
        String s = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if (s.equals("https") || s.equals("http")) { if (!(conApp(u) && enSuApp(a, u))) navegador(a, u); return; }
        // Solo esquemas conocidos: una página no puede pedirle otra cosa al celular.
        if (s.equals("tel") || s.equals("mailto") || s.equals("geo") || s.equals("whatsapp")) {
            try { a.startActivity(new Intent(s.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { aviso(a); }
        }
    }

    static void calendario(Activity a, Reserva r) {
        long t = r.cuando(12, 0);
        if (t == 0) return;
        Intent i = new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.Events.TITLE, r.titulo() + " · " + a.getString(R.string.app_name))
            .putExtra(CalendarContract.Events.DESCRIPTION, a.getString(R.string.reserva_n, r.id()) + "\n" + r.voucher()).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, t);
        if (!r.conHora()) i.putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, true);
        try { a.startActivity(i); } catch (ActivityNotFoundException e) { aviso(a); }
    }

    private static boolean conApp(Uri u) {
        String h = u.getHost() == null ? "" : u.getHost().toLowerCase();
        for (String d : CON_APP) if (h.equals(d) || h.endsWith("." + d)) return true;
        return h.endsWith("google.com") && String.valueOf(u.getPath()).startsWith("/maps");
    }

    private static boolean enSuApp(Activity a, Uri u) {
        Intent i = new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            try { a.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_REQUIRE_NON_BROWSER)); return true; } catch (ActivityNotFoundException e) { return false; }
        }
        String h = String.valueOf(u.getHost());
        if (h.contains("wa.me") || h.contains("whatsapp")) for (String p : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
            try { a.startActivity(new Intent(i).setPackage(p)); return true; } catch (ActivityNotFoundException e) { /* la siguiente */ }
        }
        return false;
    }

    private static void navegador(Activity a, Uri u) {
        try {
            new CustomTabsIntent.Builder().setShowTitle(true).setDefaultColorSchemeParams(new CustomTabColorSchemeParams.Builder().setToolbarColor(a.getColor(R.color.fondo)).build()).build().launchUrl(a, u);
        } catch (ActivityNotFoundException e) { aviso(a); }
    }

    private static void aviso(Activity a) { Toast.makeText(a, R.string.sin_app, Toast.LENGTH_SHORT).show(); }
}
