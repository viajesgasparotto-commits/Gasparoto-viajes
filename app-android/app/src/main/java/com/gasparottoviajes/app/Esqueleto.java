package com.gasparottoviajes.app;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Shader;
import android.view.View;

/** Silueta de la página mientras carga: se ve algo enseguida en lugar de una pantalla en blanco. */
final class Esqueleto extends View {
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Matrix m = new Matrix();
    private final float dp;
    private final boolean ficha;
    private LinearGradient brillo;

    Esqueleto(Context c, boolean ficha) { super(c); this.ficha = ficha; dp = getResources().getDisplayMetrics().density; setBackgroundColor(c.getColor(R.color.fondo)); }

    @Override protected void onSizeChanged(int w, int h, int ow, int oh) {
        brillo = new LinearGradient(0, 0, w, 0, new int[]{0xFFE8F0F7, 0xFFF6F9FC, 0xFFE8F0F7}, new float[]{0.2f, 0.5f, 0.8f}, Shader.TileMode.CLAMP);
        p.setShader(brillo);
    }

    private void caja(Canvas c, float x, float y, float ancho, float alto, float r) { c.drawRoundRect(x, y, x + ancho, y + alto, r * dp, r * dp, p); }

    @Override protected void onDraw(Canvas c) {
        float w = getWidth(), g = 16 * dp, a = w - 2 * g;
        m.setTranslate(((System.currentTimeMillis() % 1300) / 1300f * 2.4f - 1.2f) * w, 0); brillo.setLocalMatrix(m);
        if (ficha) {
            caja(c, g, 8 * dp, a, 200 * dp, 10); caja(c, g, 232 * dp, a * .7f, 26 * dp, 6); caja(c, g, 272 * dp, a * .5f, 14 * dp, 5);
            caja(c, g, 308 * dp, a, 190 * dp, 12); caja(c, g, 522 * dp, a, 14 * dp, 5); caja(c, g, 546 * dp, a * .9f, 14 * dp, 5); caja(c, g, 570 * dp, a * .6f, 14 * dp, 5);
        } else {
            for (int i = 0; i < 3; i++) caja(c, g + i * 112 * dp, 18 * dp, 100 * dp, 40 * dp, 20);
            for (float y = 80 * dp; y < getHeight(); y += 300 * dp) { caja(c, g, y, a, 200 * dp, 10); caja(c, g, y + 216 * dp, a * .6f, 20 * dp, 6); caja(c, g, y + 248 * dp, a * .4f, 14 * dp, 5); }
        }
        if (isShown()) postInvalidateOnAnimation();
    }
}
