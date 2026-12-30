#!/usr/bin/env bash
# Instala la app en el teléfono simulado de GitHub, la abre y saca fotos de la pantalla. La llama .github/workflows/app-android.yml.
set -u
APP=com.gasparottoviajes.app; F=fotos; mkdir -p $F
foto() { [ "$1" = 1-inicio ] || cartel; adb exec-out screencap -p > "$F/$1.png"; adb shell dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity" | sed "s/^/$1: /" | tee -a $F/registro.txt; }
cartel() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -q "aerr_wait" && adb shell input tap 540 1358 && sleep 3; true; }
abrir() { adb shell am force-stop $APP; adb shell am force-stop com.android.chrome; adb shell am start -W -n $APP/.LauncherActivity "$@" >> $F/registro.txt; }
opciones() { adb shell "echo '_ --disable-fre --no-default-browser-check --no-first-run $1' > /data/local/tmp/chrome-command-line"; adb shell chmod 644 /data/local/tmp/chrome-command-line; }
adb root; sleep 3; adb wait-for-device
adb shell getprop ro.build.version.release | sed 's/^/Android /' | tee $F/registro.txt
adb shell dumpsys package com.android.chrome | grep -m1 versionName | tee -a $F/registro.txt
adb shell settings put global hide_error_dialogs 1; sleep 45; cartel # recién encendido va muy lento
adb shell am set-debug-app --persistent com.android.chrome
adb install -r "$1" | tee -a $F/registro.txt
adb logcat -c
opciones ""; abrir; sleep 1; foto 1-inicio; sleep 30; foto 2-portada-sin-verificar
opciones "--disable-digital-asset-link-verification-for-url=https://gasparottoviajes.com"
abrir; sleep 30; foto 3-portada
abrir -a android.intent.action.VIEW -d https://gasparottoviajes.com/paquetes/tango-porteno/; sleep 25; foto 4-paseo
cartel; adb shell input tap 684 2040; sleep 3; adb shell input tap 887 2245; sleep 6; foto 7-reservar
adb shell input keyevent KEYCODE_HOME; sleep 2; adb shell input swipe 540 1300 540 300 300; sleep 6; foto 5-icono
# Las fotos AVIF salen verdes con la placa de video simulada: la misma página sin ella muestra si la foto está bien.
opciones "--disable-gpu-rasterization --disable-digital-asset-link-verification-for-url=https://gasparottoviajes.com"
abrir -a android.intent.action.VIEW -d https://gasparottoviajes.com/paquetes/tango-porteno/; sleep 25; foto 8-paseo-sin-placa
adb shell pm disable-user --user 0 com.android.chrome; abrir; sleep 30; foto 6-sin-chrome; adb shell pm enable com.android.chrome
adb logcat -d -s AndroidRuntime:E TWALauncherActivity:* DigitalAssetLinks:* OriginVerifier:* | tail -60 >> $F/registro.txt
! grep -A3 "FATAL EXCEPTION" $F/registro.txt | grep -q $APP
