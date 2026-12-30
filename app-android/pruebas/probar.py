#!/usr/bin/env python3
"""Usa la app en el teléfono simulado como lo haría un cliente y saca fotos. La llama .github/workflows/app-android.yml.
  probar.py <apk local> <apk prueba>   (el primero contra la copia local de la web, el segundo contra la web real, solo para mirar)"""
import re, subprocess, sys, time, xml.etree.ElementTree as X
from pathlib import Path
APP = "com.gasparottoviajes.app"; F = Path("fotos"); F.mkdir(exist_ok=True); fallas = []; n = 0
def adb(*a, bin=False):
    r = subprocess.run(["adb", *a], capture_output=True, timeout=120); return r.stdout if bin else (r.stdout + r.stderr).decode("utf8", "replace")
def sh(c): return adb("shell", c)
def nodos():
    for _ in range(6):
        sh("rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml"); t = adb("exec-out", "cat", "/sdcard/u.xml", bin=True)
        try: r = X.fromstring(t[t.index(b"<?xml"):])
        except (ValueError, X.ParseError): time.sleep(1.5); continue
        l = [x.attrib for x in r.iter("node")]
        w = [x for x in l if x.get("resource-id", "").endswith("aerr_wait")]
        if w: tocar_en(w[0]); time.sleep(3); continue   # "Pixel Launcher no responde": es del simulador
        return l
    return []
def centro(x): a = list(map(int, re.findall(r"-?\d+", x["bounds"]))); return (a[0] + a[2]) // 2, (a[1] + a[3]) // 2
def tocar_en(x): sh("input tap %d %d" % centro(x))
def buscar(p, espera=20, ultimo=False):
    fin = time.time() + espera
    while True:
        l = [x for x in nodos() if re.search(p, x.get("text", "")) or re.search(p, x.get("content-desc", ""))]
        l = [x for x in l if (lambda b: b[2] - b[0] > 4 and b[3] - b[1] > 4)(list(map(int, re.findall(r"-?\d+", x["bounds"]))))]
        if l: return l[-1 if ultimo else 0]
        if time.time() > fin: return None
        time.sleep(1)
def tocar(p, ultimo=False, espera=20, y=2.5):
    x = buscar(p, espera, ultimo)
    if not x: fallas.append(f"no apareció: {p}"); print("  ✗ no apareció", p); foto("falta"); return False
    tocar_en(x); print("  · toqué", p, x["bounds"]); time.sleep(y); return True
def ver(p, que, espera=20):
    ok = buscar(p, espera) is not None; print(("  ✓ " if ok else "  ✗ ") + que)
    if not ok: fallas.append(que); foto("falta")
    return ok
def foto(nombre):
    global n; n += 1; (F / f"{n:02d}-{nombre}.png").write_bytes(adb("exec-out", "screencap", "-p", bin=True))
def arriba(): return (re.search(r"topResumedActivity=.*? (\S+/\S+)", sh("dumpsys activity activities")) or [0, "?"])[1]
def atras(): sh("input keyevent 4"); time.sleep(2)
def abrir(): sh(f"am force-stop {APP}"); sh(f"am start -W -n {APP}/.LauncherActivity"); time.sleep(6)

print("Android", sh("getprop ro.build.version.release").strip(), "| WebView", (re.search(r"Current WebView package.*?\((.*?)\)", sh("dumpsys webviewupdate"), re.S) or [0, "?"])[1])
time.sleep(30); nodos(); sh("cmd uimode night no"); sh("settings put system accelerometer_rotation 0"); adb("logcat", "-c")
print("1) Compra completa con la copia local"); print(adb("install", "-r", sys.argv[1]).strip()); adb("reverse", "tcp:8788", "tcp:8788")
sh(f"cmd locale set-app-locales {APP} --locales pt"); abrir(); ver("^Passeios$", "menú de abajo"); tocar("^Recusar$", espera=8); foto("inicio")
tocar("^Passeios$", y=4); foto("paseos"); tocar("City Tour Clássico", y=5); foto("paseo"); ver("^Voltar$", "barra con volver")
tocar("^Salvar nos favoritos$", y=1); foto("favorito-guardado")
tocar("^Reservar$", ultimo=True, y=3); foto("reservar"); ver("Data e pessoas", "se abre la reserva")
atras(); ver("^Voltar$", "atrás cierra la reserva y no sale del paseo")
tocar("^Reservar$", ultimo=True, y=3); tocar(r"^(seg|ter|qua|qui|sex|sáb|dom)\b.*\d", y=2); tocar("^Continuar", ultimo=True, y=3); foto("tus-datos")
campos = [x for x in nodos() if x.get("class") == "android.widget.EditText"]
if len(campos) < 2: fallas.append("no están los campos de nombre y teléfono")
for x, t in zip(campos, ("Teste%sLocal", "+5511988880000")): tocar_en(x); time.sleep(1.5); sh(f"input text '{t}'"); time.sleep(1)
foto("teclado"); atras() if "mInputShown=true" in sh("dumpsys input_method") else None
tocar(r"Pagar|Pix e reservar|Reservar meu lugar|Gerar", ultimo=True, y=5); foto("pix"); tocar(r"Copiar", y=2); foto("pix-copiado"); ver("(?i)copiad", "copia el código Pix")
atras(); atras(); foto("despues-del-pix")
abrir(); tocar("^Favoritos$", y=3); foto("favoritos"); ver("City Tour Clássico", "el paseo quedó guardado")
tocar("^Mais$", y=2); foto("mas"); tocar("Falar no WhatsApp", y=6); a = arriba(); print("  WhatsApp abre", a); foto("whatsapp"); (APP in a and "MainActivity" in a) and fallas.append("WhatsApp no abrió afuera")
abrir(); tocar("^Mais$"); tocar("^Moeda$", y=2); foto("moneda"); tocar("Peso argentino", y=4); tocar("^Passeios$", y=5); foto("pesos")
tocar("^Buscar passeios$", y=4); sh("input text tango"); time.sleep(2); foto("buscar")
print("2) Sin conexión"); abrir(); adb("reverse", "--remove-all"); tocar("^Passeios$", y=4); foto("sin-conexion"); ver("Sem conexão", "aviso sin conexión")
adb("reverse", "tcp:8788", "tcp:8788"); tocar("^Tentar de novo$", y=5); ver("City Tour Clássico", "vuelve al reintentar")
tocar("^Mais$"); tocar("^Idioma$"); tocar("^Español$", y=7); foto("espanol"); ver("^Paseos$", "cambia a español")
sh(f"cmd locale set-app-locales {APP} --locales pt")
print("3) La web real, solo mirar"); print(adb("install", "-r", sys.argv[2]).strip()); abrir(); time.sleep(6); tocar("^Recusar$", espera=6); foto("real-inicio")
tocar("^Passeios$", y=8); foto("real-paseos"); tocar("^Tango$", y=8); foto("real-tango")
sh(f"am start -W -a android.intent.action.VIEW -d https://gasparottoviajes.com/paquetes/tango-porteno/ {APP}"); time.sleep(10); foto("real-paseo")
sh("input swipe 540 1700 540 700 300"); time.sleep(3); foto("real-paseo-abajo")
sh(f"am start -W -n {APP}/.MainActivity --es seccion 3"); time.sleep(3)
sh("input keyevent 3"); time.sleep(3); sh("input swipe 540 1300 540 300 300"); time.sleep(5); foto("icono")
log = adb("logcat", "-d", "-v", "brief"); (F / "registro.txt").write_text("\n".join(l for l in log.splitlines() if re.search(r"AndroidRuntime|chromium.*(ERROR|Uncaught)|" + APP, l))[-60000:])
if re.search(r"FATAL EXCEPTION[\s\S]{0,200}" + re.escape(APP), log): fallas.append("la app se cerró sola"); print(log[log.index("FATAL EXCEPTION"):][:3000])
print("\nFALLAS:\n- " + "\n- ".join(fallas) if fallas else "\nTodo OK"); sys.exit(bool(fallas))
