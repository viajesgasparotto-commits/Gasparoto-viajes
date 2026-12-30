package com.gasparottoviajes.app;

import android.content.pm.ActivityInfo;
import android.os.Build;
import android.os.Bundle;

/** Abre la web a pantalla completa. Todo lo demás (precios, reservas, pagos) vive en gasparottoviajes.com. */
public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // En Android 8.0 fijar la orientación con fondo transparente cierra la app.
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.O) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
    }
}
