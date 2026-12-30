package com.gasparottoviajes.app;

import android.app.Activity;
import android.app.Application;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.google.androidbrowserhelper.trusted.WebViewFallbackActivity;

/** Sin un navegador compatible la web se ve dentro de la app: desde Android 15 hay que dejar lugar a la hora y a los botones del celular. */
public class App extends Application implements Application.ActivityLifecycleCallbacks {
    @Override public void onCreate() { super.onCreate(); registerActivityLifecycleCallbacks(this); }

    @Override public void onActivityStarted(Activity a) {
        if (!(a instanceof WebViewFallbackActivity)) return;
        View v = a.findViewById(android.R.id.content);
        v.setBackgroundColor(Color.WHITE);
        // Hasta Android 14 las barras se pintan acá; desde Android 15 son transparentes y se ve el blanco de atrás.
        a.getWindow().setStatusBarColor(Color.WHITE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) a.getWindow().setNavigationBarColor(Color.WHITE);
        WindowCompat.getInsetsController(a.getWindow(), v).setAppearanceLightStatusBars(true);
        WindowCompat.getInsetsController(a.getWindow(), v).setAppearanceLightNavigationBars(true);
        ViewCompat.setOnApplyWindowInsetsListener(v, (w, i) -> {
            Insets b = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            w.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(v);
    }

    @Override public void onActivityCreated(Activity a, Bundle b) {}
    @Override public void onActivityResumed(Activity a) {}
    @Override public void onActivityPaused(Activity a) {}
    @Override public void onActivityStopped(Activity a) {}
    @Override public void onActivitySaveInstanceState(Activity a, Bundle b) {}
    @Override public void onActivityDestroyed(Activity a) {}
}
