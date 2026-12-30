package com.gasparottoviajes.app;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.google.android.material.datepicker.CalendarConstraints;
import com.google.android.material.datepicker.DateValidatorPointForward;
import com.google.android.material.datepicker.MaterialDatePicker;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import java.io.IOException;
import java.text.DateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.TimeZone;

/** "Minha viagem": cuenta regresiva y las reservas hechas en la app. */
@SuppressLint("ViewConstructor")
final class VistaViaje extends ScrollView {
    private final MainActivity a;
    private final View cabeza;
    private final LinearLayout lista;
    private boolean preguntando;

    VistaViaje(MainActivity a) {
        super(a); this.a = a;
        LinearLayout c = (LinearLayout) LayoutInflater.from(a).inflate(R.layout.viaje, this, false);
        cabeza = c.findViewById(R.id.cabeza); lista = c.findViewById(R.id.lista);
        c.findViewById(R.id.fecha).setOnClickListener(v -> elegir());
        c.findViewById(R.id.borrar).setOnClickListener(v -> poner(0));
        ((TextView) c.findViewById(R.id.vacio).findViewById(R.id.ver)).setOnClickListener(v -> a.irA(Sitio.PASEOS, null));
        addView(c);
    }

    private SharedPreferences caja() { return a.getSharedPreferences("viaje", Context.MODE_PRIVATE); }
    private static long hoy() { Calendar c = Calendar.getInstance(); c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0); return c.getTimeInMillis(); }

    void leer() {
        long dia = caja().getLong("dia", 0); int faltan = (int) Math.round((dia - hoy()) / 86400000.0);
        if (dia != 0 && faltan < -15) { poner(0); return; } // el viaje ya fue
        ((TextView) cabeza.findViewById(R.id.numero)).setText(dia == 0 ? a.getString(R.string.cuando) : faltan > 0 ? a.getResources().getQuantityString(R.plurals.faltan, faltan, faltan) : a.getString(faltan == 0 ? R.string.hoy : R.string.en_viaje));
        ((TextView) cabeza.findViewById(R.id.detalle)).setText(dia == 0 ? a.getString(R.string.cuando_txt) : DateFormat.getDateInstance(DateFormat.LONG, a.getResources().getConfiguration().getLocales().get(0)).format(new Date(dia)));
        ((TextView) cabeza.findViewById(R.id.fecha)).setText(dia == 0 ? R.string.elegir_fecha : R.string.cambiar);
        cabeza.findViewById(R.id.borrar).setVisibility(dia == 0 ? GONE : VISIBLE);
        reservas(); consultar();
    }

    private void poner(long dia) { caja().edit().putLong("dia", dia).apply(); Avisos.viaje(a, dia); leer(); }

    private void elegir() {
        MaterialDatePicker<Long> d = MaterialDatePicker.Builder.datePicker().setTitleText(R.string.cuando)
            .setCalendarConstraints(new CalendarConstraints.Builder().setValidator(DateValidatorPointForward.now()).build()).build();
        d.addOnPositiveButtonClickListener(utc -> {
            Calendar u = Calendar.getInstance(TimeZone.getTimeZone("UTC")), l = Calendar.getInstance(); u.setTimeInMillis(utc);
            l.clear(); l.set(u.get(Calendar.YEAR), u.get(Calendar.MONTH), u.get(Calendar.DATE));
            poner(l.getTimeInMillis()); Avisos.permiso(a, a.permiso);
        });
        d.show(a.getSupportFragmentManager(), "fecha");
    }

    private void reservas() {
        List<Reserva> l = Reserva.todas(a);
        lista.removeAllViews();
        ((View) lista.getParent()).findViewById(R.id.vacio).setVisibility(l.isEmpty() ? VISIBLE : GONE);
        for (Reserva r : l) {
            View f = LayoutInflater.from(a).inflate(R.layout.reserva, lista, false); String e = r.estado(); boolean paga = e.equals(Reserva.PAGADA), espera = e.equals(Reserva.PENDIENTE);
            TextView estado = f.findViewById(R.id.estado);
            estado.setText(paga ? R.string.pagada : espera ? R.string.pendiente : e.equals(Reserva.CANCELADA) ? R.string.cancelada : R.string.vencida);
            estado.setTextColor(a.getColor(paga ? R.color.whatsapp : espera ? R.color.marca : R.color.gris));
            ((TextView) f.findViewById(R.id.titulo)).setText(r.titulo());
            ((TextView) f.findViewById(R.id.cuando)).setText(r.fechaLarga(a));
            String t = r.totalTxt(), p = a.getResources().getQuantityString(R.plurals.personas, r.personas(), r.personas());
            ((TextView) f.findViewById(R.id.detalle)).setText(p + (t.isEmpty() ? "" : " · " + t) + " · " + a.getString(R.string.reserva_n, r.id()));
            TextView uno = f.findViewById(R.id.principal), cal = f.findViewById(R.id.calendario);
            uno.setText(paga ? R.string.voucher : espera ? R.string.pagar : R.string.reservar_otra);
            uno.setOnClickListener(v -> DetalleActivity.abrir(a, paga ? r.voucher() : r.url()));
            cal.setVisibility(paga && !r.paso() ? VISIBLE : GONE); cal.setOnClickListener(v -> Fuera.calendario(a, r));
            f.findViewById(R.id.whatsapp).setOnClickListener(v -> Fuera.abrir(a, Uri.parse(a.wa + "?text=" + Uri.encode(a.getString(R.string.consulta_txt, r.id(), r.titulo())))));
            f.setAlpha(r.paso() || (!paga && !espera) ? .65f : 1);
            f.setOnLongClickListener(v -> {
                new MaterialAlertDialogBuilder(a).setTitle(R.string.quitar_reserva).setMessage(R.string.quitar_reserva_txt).setNegativeButton(R.string.no, null)
                    .setPositiveButton(R.string.sacar, (d, n) -> { Avisos.olvidar(a, r.id()); Reserva.quitar(a, r.id()); reservas(); }).show();
                return true;
            });
            lista.addView(f);
        }
    }

    /** Las que esperan el pago se preguntan a la web cada vez que se abre la pantalla. */
    private void consultar() {
        if (preguntando) return;
        preguntando = true; Context c = a.getApplicationContext();
        new Thread(() -> {
            boolean cambio = false;
            for (Reserva r : Reserva.todas(c)) if (!r.estado().equals(Reserva.PAGADA) && !r.estado().equals(Reserva.CANCELADA) && !r.paso()) {
                String antes = r.estado();
                try { String v = Reserva.consultar(c, r); if (!v.equals(antes)) { cambio = true; if (v.equals(Reserva.PAGADA)) Avisos.recordar(c, r); } } catch (IOException e) { /* sin red: queda lo guardado */ }
            }
            boolean hay = cambio;
            a.runOnUiThread(() -> { preguntando = false; if (hay && !a.isDestroyed()) reservas(); });
        }).start();
    }
}
