#!/usr/bin/env python3
"""Usa la app en el teléfono simulado como lo haría un cliente y saca fotos. La llama .github/workflows/app-android.yml.
  probar.py local|real <apk>   (local: compra completa contra la copia de la web; real: solo mira la web de verdad)"""
import re, subprocess, sys, time, urllib.request, xml.etree.ElementTree as X
from pathlib import Path
APP = "com.gasparottoviajes.app"; F = Path("fotos"); F.mkdir(exist_ok=True); fallas = []; n = 0; T0 = time.time()
def p(*a): print(f"[{int(time.time() - T0):4d}s]", *a, flush=True)
cortes = 0
def adb(*a, bin=False):
    global cortes
    for vez in range(3):
        try: r = subprocess.run(["adb", *a], capture_output=True, timeout=40)
        except subprocess.TimeoutExpired: return b"" if bin else ""
        if not re.search(rb"device offline|no devices/emulators|device '.*' not found|error: closed", r.stderr): break
        # El simulador se desconectó (no es la app): se vuelve a enganchar y se repite.
        cortes += 1; print(f"  (se cortó el simulador, corte {cortes})", flush=True); subprocess.run(["adb", "reconnect", "offline"], capture_output=True)
        try: subprocess.run(["adb", "wait-for-device"], timeout=20)
        except subprocess.TimeoutExpired: pass
        time.sleep(3)
    else: print("EL SIMULADOR SE CAYÓ (no es la app): repetir la prueba. Fallas hasta acá:", fallas, flush=True); sys.exit(3)
    return r.stdout if bin else (r.stdout + r.stderr).decode("utf8", "replace")
def sh(c): return adb("shell", c)
def web(c): return urllib.request.urlopen("http://localhost:8788" + c, timeout=10).read()
def nodos():
    for _ in range(3):
        t = adb("exec-out", "uiautomator dump /dev/tty", bin=True)
        try: r = X.fromstring(t[t.index(b"<?xml"):t.rindex(b"</hierarchy>") + 12])
        except (ValueError, X.ParseError): time.sleep(1); continue
        l = [x.attrib for x in r.iter("node")]
        w = [x for x in l if x.get("resource-id", "").endswith("aerr_wait")]
        if w: tocar_en(w[0]); time.sleep(3); continue   # "Pixel Launcher no responde": es del simulador
        return l
    return []
def caja(x): return list(map(int, re.findall(r"-?\d+", x["bounds"])))
def tocar_en(x): a = caja(x); sh("input tap %d %d" % ((a[0] + a[2]) // 2, (a[1] + a[3]) // 2))
K = 1
DIA = r"(?i)^(segunda|terça|quarta|quinta|sexta|sábado|domingo).*\d"
def deslizar(a, b, c, d, ms): sh("input swipe %d %d %d %d %d" % (a * K, b * K, c * K, d * K, ms))
def buscar(q, espera=14, ultimo=False):
    fin = time.time() + espera
    while True:
        l = [x for x in nodos() if (re.search(q, x.get("text", "")) or re.search(q, x.get("content-desc", ""))) and caja(x)[2] - caja(x)[0] > 4 and caja(x)[3] - caja(x)[1] > 4]
        if l: return l[-1 if ultimo else 0]
        if time.time() > fin: return None
        time.sleep(.5)
def tocar(q, ultimo=False, espera=14, y=1.5, opcional=False):
    x = buscar(q, espera, ultimo)
    if not x:
        if not opcional: fallas.append(f"no apareció: {q}"); p("✗ no apareció", q); foto("falta")
        return False
    tocar_en(x); p("· toqué", q, x["bounds"]); time.sleep(y); return True
def ver(q, que, espera=14):
    ok = buscar(q, espera) is not None; p("✓" if ok else "✗", que)
    if not ok: fallas.append(que); foto("falta")
    return ok
def foto(nombre):
    global n; n += 1; (F / f"{n:02d}-{nombre}.png").write_bytes(adb("exec-out", "screencap", "-p", bin=True))
def arriba(): m = re.search(r"topResumedActivity=.*? (\S+/\S+)", sh("dumpsys activity activities")); return m[1] if m else "?"
def atras(): sh("input keyevent 4"); time.sleep(1.5)
def cerrar(): sh(f"am force-stop {APP}")
def abrir(y=4): cerrar(); sh(f"am start -W -n {APP}/.LauncherActivity"); time.sleep(y)
def red(si): sh("svc wifi %s; svc data %s" % (("enable",) * 2 if si else ("disable",) * 2)); time.sleep(8 if si else 3)
def aviso(q, que, espera=70):
    fin = time.time() + espera
    while time.time() < fin:
        if re.search(q, sh("dumpsys notification --noredact")): p("✓", que); return True
        time.sleep(3)
    fallas.append(que); p("✗", que); return False

p("Android", sh("getprop ro.build.version.release").strip(), "|", (re.search(r"Current WebView package.*", sh("dumpsys webviewupdate")) or ["?"])[0])
# Pantalla de 720 × 1600 con la misma cantidad de contenido: el simulador dibuja sin placa de video y con 1080 se cuelga.
sh("wm size 720x1600; wm density 280; settings put global hide_error_dialogs 1"); K = 720 / 1080
time.sleep(20); nodos(); adb("logcat", "-c")
def portugues(): sh(f"am start -W -n {APP}/.LauncherActivity"); time.sleep(3); p("  idioma:", sh(f"cmd locale set-app-locales {APP} --user 0 --locales pt-BR").strip(), sh(f"cmd locale get-app-locales {APP} --user 0").strip()); time.sleep(3)
if sys.argv[1] == "local":
    p("1) Compra completa con la copia local", adb("install", "-r", sys.argv[2]).strip()); portugues(); time.sleep(25); web("/__aviso?t=Oferta%20de%20ver%C3%A3o&c=/paquetes/palacio-tango/"); abrir(7)
    foto("ofrecer"); tocar("^Ativar avisos$", espera=12); foto("permiso"); tocar("^Allow$|^Permitir$", espera=8); ver("^Os mais procurados$", "portada propia con los paseos"); foto("inicio"); aviso("Oferta de ver", "llega la notificación escrita en el panel", 40)
    sh("cmd statusbar expand-notifications"); time.sleep(2); foto("novedad"); tocar("Oferta de ver", y=6); sh("cmd statusbar collapse"); foto("novedad-abierta"); ver("Palacio Tango", "la notificación del panel abre su paseo"); abrir(5)
    deslizar(540, 1700, 540, 600, 250); time.sleep(1.5); foto("inicio-abajo")
    tocar("^Passeios$", ultimo=True, y=3); foto("paseos"); tocar("^City tour$"); tocar("^City Tour Clássico", y=4); tocar("^Recusar$", espera=6, opcional=True); ver("^Voltar$", "barra con volver"); foto("paseo")
    tocar("^Salvar nos favoritos$"); web("/__precio?s=city-tour-classico&p=R$%20120"); foto("favorito-guardado")
    tocar("^Reservar$", ultimo=True, y=2); ver("Data e pessoas", "se abre la reserva"); foto("reservar")
    atras(); ver("^Voltar$", "atrás cierra la reserva y no sale del paseo")
    tocar("^Reservar$", ultimo=True, y=2); tocar(DIA, ultimo=True); tocar("^Continuar", ultimo=True, y=2); foto("datos")
    sh("input keyevent 3"); aviso("Quer terminar a sua reserva", "recuerda la reserva por la mitad", 60); aviso("Baixou de preço", "avisa que bajó de precio un favorito", 60); sh("cmd statusbar expand-notifications"); time.sleep(2); foto("aviso-reserva"); tocar("Quer terminar a sua reserva", y=5); sh("cmd statusbar collapse"); foto("vuelve")
    if not buscar("^Reservar$", 8): sh(f"am start -W -a android.intent.action.VIEW -d http://10.0.2.2:8788/paquetes/city-tour-classico/ -n {APP}/.MainActivity"); time.sleep(4)
    tocar("^Reservar$", ultimo=True, y=2); tocar(DIA, ultimo=True); tocar("^Continuar", ultimo=True, y=2)
    campos = [x for x in nodos() if x.get("class") == "android.widget.EditText"]
    if len(campos) < 2: fallas.append("no están los campos de nombre y teléfono")
    for x, t in zip(campos, ("Teste", "+5511988880000")): tocar_en(x); time.sleep(1.2); sh(f"input text '{t}'"); time.sleep(.6)
    foto("teclado"); atras(); tocar(r"(?i)pagar|garantir|reservar meu|gerar|confirmar", ultimo=True, y=4); foto("pix"); tocar(r"(?i)copiar", y=1); foto("pix-copiado"); ver("(?i)copiad", "copia el código Pix")
    sh("input keyevent 3"); time.sleep(1); web("/__pay"); aviso("Pagamento confirmado", "avisa que entró el pago con la app cerrada"); aviso("Amanhã: City Tour|Hoje: City Tour", "recuerda el paseo", 40)
    sh("cmd statusbar expand-notifications"); time.sleep(3); foto("notificaciones"); tocar("Pagamento confirmado|Amanhã: City Tour", y=4); sh("cmd statusbar collapse"); foto("mi-viaje"); ver("Paga e confirmada", "la reserva pagada está en Minha viagem")
    tocar("^Escolher a data$", y=2); tocar(r"(?i)\b31 de dez"); foto("fecha"); tocar("^OK$|^Confirm", espera=5); foto("mi-viaje-fecha")
    tocar("^Voucher$", y=3); foto("voucher"); atras(); tocar("^Calendário$", y=4); p("  calendario abre", arriba()); foto("calendario"); atras()
    p("2) Lo demás"); abrir(); tocar("^Favoritos$", y=3); ver("City Tour Clássico", "el paseo quedó guardado"); foto("favoritos")
    tocar("^Mais$"); foto("mas"); tocar("Falar no WhatsApp", y=4); a = arriba(); p("  WhatsApp abre", a); (APP in a) and fallas.append("WhatsApp no abrió afuera")
    abrir(); ver("^Vistos há pouco$", "vistos hace poco"); foto("vistos"); tocar("^Mais$"); tocar("^Moeda$"); foto("moneda"); tocar("Peso argentino", y=3); tocar("^Passeios$", ultimo=True, y=3); foto("pesos")
    tocar("^Início$"); tocar("Buscar tango", y=3); sh("input text tigre"); time.sleep(1.5); foto("buscar"); ver("Tigre e Delta", "encuentra al escribir")
    p("3) Sin conexión"); red(False); abrir(); foto("sin-conexion-portada"); ver("^Os mais procurados$", "la portada abre sin conexión"); tocar("^Viagem$"); tocar("^Voucher$", y=4); foto("voucher-sin-conexion"); ver("(?i)voucher de reserva", "el voucher abre sin conexión"); atras()
    tocar("^Passeios$", ultimo=True, y=2); tocar("^Tango$"); tocar("^Palacio Tango", y=4); ver("Sem conexão", "aviso sin conexión"); foto("sin-conexion"); red(True); tocar("^Tentar de novo$", y=3); ver("^Reservar$", "vuelve al reintentar"); atras()
    tocar("^Mais$"); tocar("^Idioma$"); tocar("^Español$", y=5); ver("^Paseos$", "cambia a español"); foto("espanol")
else:
    p("La web real, solo mirar", adb("install", "-r", sys.argv[2]).strip()); portugues(); abrir(9); foto("ofrecer"); tocar("^Ativar avisos$", espera=10); tocar("^Allow$|^Permitir$", espera=8); foto("inicio"); ver("^Os mais procurados$", "portada propia con los paseos")
    for i in range(1, 5): deslizar(540, 1800, 540, 500, 350); time.sleep(2.5); foto(f"inicio-{i}")
    tocar("^Passeios$", ultimo=True, y=5); foto("paseos"); tocar("^Tango$", y=4); foto("tango"); tocar("^Tango Porteño", y=8); foto("paseo"); tocar("^Recusar$", espera=6, opcional=True)
    deslizar(540, 1700, 540, 700, 300); time.sleep(2); foto("paseo-abajo"); tocar("^Salvar nos favoritos$"); tocar("^Allow$|^Permitir$", espera=6, opcional=True); atras(); tocar("^Favoritos$", y=4); foto("favoritos"); tocar("^Viagem$"); foto("viaje"); tocar("^Mais$"); foto("mas")
    tocar("Dicas de Buenos Aires", y=6); foto("blog"); atras(); sh("input keyevent 3"); time.sleep(2); deslizar(540, 1300, 540, 300, 300); time.sleep(4); foto("icono")
log = adb("logcat", "-d", "-v", "brief"); (F / "registro.txt").write_text("\n".join(l for l in log.splitlines() if re.search(r"AndroidRuntime|chromium.*(ERROR|Uncaught)|" + APP, l))[-60000:])
if re.search(r"FATAL EXCEPTION[\s\S]{0,200}" + re.escape(APP), log): fallas.append("la app se cerró sola"); print(log[log.index("FATAL EXCEPTION") - 200:][:3500])
print("\nFALLAS:\n- " + "\n- ".join(fallas) if fallas else "\nTodo OK"); sys.exit(bool(fallas))
