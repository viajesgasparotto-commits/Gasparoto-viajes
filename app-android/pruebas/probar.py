#!/usr/bin/env python3
"""Usa la app en el teléfono simulado como lo haría un cliente y saca fotos. La llama .github/workflows/app-android.yml.
  probar.py local|real <apk>   (local: compra completa contra la copia de la web; real: solo mira la web de verdad)"""
import re, subprocess, sys, time, urllib.request, xml.etree.ElementTree as X
from pathlib import Path
APP = "com.gasparottoviajes.app"; F = Path("fotos"); F.mkdir(exist_ok=True); fallas = []; n = 0; T0 = time.time()
def p(*a): print(f"[{int(time.time() - T0):4d}s]", *a, flush=True)
def adb(*a, bin=False):
    try: r = subprocess.run(["adb", *a], capture_output=True, timeout=40)
    except subprocess.TimeoutExpired: return b"" if bin else ""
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
def aviso(q, que, espera=70):
    fin = time.time() + espera
    while time.time() < fin:
        if re.search(q, sh("dumpsys notification --noredact")): p("✓", que); return True
        time.sleep(3)
    fallas.append(que); p("✗", que); return False

if "pt" not in sh("getprop persist.sys.locale"): sh("setprop persist.sys.locale pt-BR; stop; start"); time.sleep(45)
p("Android", sh("getprop persist.sys.locale").strip(), sh("getprop ro.build.version.release").strip(), "|", (re.search(r"Current WebView package.*", sh("dumpsys webviewupdate")) or ["?"])[0])
time.sleep(20); nodos(); adb("logcat", "-c")
if sys.argv[1] == "local":
    p("1) Compra completa con la copia local", adb("install", "-r", sys.argv[2]).strip()); adb("reverse", "tcp:8788", "tcp:8788")
    sh(f"cmd locale set-app-locales {APP} --locales pt-BR"); abrir(); tocar("^Recusar$", espera=8, opcional=True); ver("^Passeios$", "menú de abajo"); foto("inicio")
    tocar("^Passeios$", y=3); foto("paseos"); tocar("City Tour Clássico", y=3); ver("^Voltar$", "barra con volver"); foto("paseo")
    tocar("^Salvar nos favoritos$"); web("/__precio?s=city-tour-classico&p=R$%20120"); foto("permiso"); tocar("^Allow$|^Permitir$", espera=6, opcional=True); foto("favorito-guardado")
    tocar("^Reservar$", ultimo=True, y=2); ver("Data e pessoas", "se abre la reserva"); foto("reservar")
    atras(); ver("^Voltar$", "atrás cierra la reserva y no sale del paseo")
    tocar("^Reservar$", ultimo=True, y=2); tocar(r"^(seg|ter|qua|qui|sex|sáb|dom)\b.*\d"); tocar("^Continuar", ultimo=True, y=2); foto("datos")
    campos = [x for x in nodos() if x.get("class") == "android.widget.EditText"]
    if len(campos) < 2: fallas.append("no están los campos de nombre y teléfono")
    for x, t in zip(campos, ("Teste", "+5511988880000")): tocar_en(x); time.sleep(1.2); sh(f"input text '{t}'"); time.sleep(.6)
    foto("teclado"); atras(); tocar(r"(?i)pagar|garantir|reservar meu|gerar|confirmar", ultimo=True, y=4); foto("pix"); tocar(r"(?i)copiar", y=1); foto("pix-copiado"); ver("(?i)copiad", "copia el código Pix")
    sh("input keyevent 3"); time.sleep(1); web("/__pay"); aviso("Pagamento confirmado", "avisa que entró el pago con la app cerrada"); aviso("Baixou de preço", "avisa que bajó de precio un favorito", 60); aviso("Amanhã: City Tour|Hoje: City Tour", "recuerda el paseo", 40)
    sh("cmd statusbar expand-notifications"); time.sleep(3); foto("notificaciones"); tocar("Pagamento confirmado|Amanhã: City Tour", y=4); foto("mi-viaje"); ver("Paga e confirmada", "la reserva pagada está en Minha viagem"); sh("cmd statusbar collapse")
    tocar("^Escolher a data$", y=2); foto("fecha"); tocar("^OK$|^Confirm$", espera=5, opcional=True) or atras()
    tocar("^Voucher$", y=3); foto("voucher"); atras(); tocar("^Calendário$", y=4); p("  calendario abre", arriba()); foto("calendario"); atras()
    abrir(); tocar("^Favoritos$", y=3); ver("City Tour Clássico", "el paseo quedó guardado"); foto("favoritos")
    tocar("^Mais$"); foto("mas"); tocar("Falar no WhatsApp", y=4); a = arriba(); p("  WhatsApp abre", a); (APP in a) and fallas.append("WhatsApp no abrió afuera")
    abrir(); tocar("^Mais$"); tocar("^Moeda$"); foto("moneda"); tocar("Peso argentino", y=3); tocar("^Passeios$", y=4); foto("pesos")
    tocar("^Buscar passeios$", y=3); sh("input text tango"); time.sleep(1.5); foto("buscar")
    p("2) Sin conexión"); abrir(); adb("reverse", "--remove-all"); tocar("^Passeios$", y=2); ver("Sem conexão", "aviso sin conexión"); foto("sin-conexion")
    adb("reverse", "tcp:8788", "tcp:8788"); tocar("^Tentar de novo$", y=3); ver("City Tour Clássico", "vuelve al reintentar")
    tocar("^Mais$"); tocar("^Idioma$"); tocar("^Español$", y=5); ver("^Paseos$", "cambia a español"); foto("espanol")
    sh(f"cmd locale set-app-locales {APP} --locales pt-BR")
else:
    p("La web real, solo mirar", adb("install", "-r", sys.argv[2]).strip()); sh(f"cmd locale set-app-locales {APP} --locales pt-BR"); abrir(8); tocar("^Recusar$", espera=6, opcional=True); foto("real-inicio")
    sh("input swipe 540 1700 540 500 300"); time.sleep(2); foto("real-inicio-abajo"); tocar("^Passeios$", y=6); foto("real-paseos")
    sh(f"am start -W -a android.intent.action.VIEW -d https://gasparottoviajes.com/paquetes/tango-porteno/ {APP}"); time.sleep(8); foto("real-paseo")
    sh("input swipe 540 1700 540 700 300"); time.sleep(2); foto("real-paseo-abajo")
    sh("input keyevent 3"); time.sleep(2); sh("input swipe 540 1300 540 300 300"); time.sleep(4); foto("icono")
log = adb("logcat", "-d", "-v", "brief"); (F / "registro.txt").write_text("\n".join(l for l in log.splitlines() if re.search(r"AndroidRuntime|chromium.*(ERROR|Uncaught)|" + APP, l))[-60000:])
if re.search(r"FATAL EXCEPTION[\s\S]{0,200}" + re.escape(APP), log): fallas.append("la app se cerró sola"); print(log[log.index("FATAL EXCEPTION") - 200:][:3500])
print("\nFALLAS:\n- " + "\n- ".join(fallas) if fallas else "\nTodo OK"); sys.exit(bool(fallas))
