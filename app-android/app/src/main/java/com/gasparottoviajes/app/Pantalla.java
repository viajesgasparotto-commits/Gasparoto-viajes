package com.gasparottoviajes.app;

import android.graphics.Color;
import android.os.Build;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

/** Hora, botones del celular y teclado: iguales en todas las versiones de Android. */
final class Pantalla {
    interface AlCambiar { void bordes(int abajo, boolean teclado); }

    private Pantalla() {}

    static void preparar(AppCompatActivity a) {
        SystemBarStyle claro = SystemBarStyle.light(Color.TRANSPARENT, 0x66000000);
        EdgeToEdge.enable(a, claro, claro);
        if (Build.VERSION.SDK_INT >= 29) a.getWindow().setNavigationBarContrastEnforced(false);
    }

    static void bordes(View raiz, AlCambiar c) {
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, i) -> {
            Insets b = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()), t = i.getInsets(WindowInsetsCompat.Type.ime());
            boolean teclado = i.isVisible(WindowInsetsCompat.Type.ime());
            v.setPadding(b.left, b.top, b.right, teclado ? t.bottom : 0);
            c.bordes(teclado ? 0 : b.bottom, teclado);
            return WindowInsetsCompat.CONSUMED;
        });
    }
}
