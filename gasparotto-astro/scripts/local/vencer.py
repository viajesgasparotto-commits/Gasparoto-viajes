# Últimos segundos del pago: pagó justo al vencer, venció sin pagar y pagó tarde, y "liberar" sin conexión. Con el servidor corriendo (ver LEEME.md).
import os, random, re, urllib.request
from playwright.sync_api import sync_playwright
O="http://localhost:8788"; malas=[]
def g(p): urllib.request.urlopen(O+p).read()
def ok(n,v): print(("✓ " if v else "✗ ")+n); malas.append(n) if not v else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox"])
    def reservar(pre="",reloj=False):
        c=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True); c.route("**/*",lambda r:(r.continue_() if "localhost" in r.request.url else r.abort())); m=c.new_page()
        m.on("pageerror",lambda e:malas.append(str(e)))
        if reloj: m.clock.install()
        m.goto(O+pre+"/paquetes/city-tour-classico/"); m.wait_for_timeout(1200)
        m.click(".gvh-buy [data-qday] >> nth=1"); m.wait_for_timeout(600); m.click("[data-next-step]"); m.wait_for_timeout(400)
        m.fill("#gv-name","Ana"); m.fill("#gv-phone","+55 11 9%08d"%random.randrange(10**8)); m.click("button[type=submit]")
        try: m.wait_for_selector("[data-ps-main]",state="visible",timeout=6000)
        except Exception: print("no abrió el Pix:",m.inner_text("form .gv-lead-msg") if m.locator("form .gv-lead-msg").count() else m.url); raise
        return m
    g("/__c?c=BR")
    estado={"r":{"status":"pendiente","paid":False,"left":60}}
    m=reservar(reloj=True); m.route("**/api/book/status*",lambda r:r.fulfill(json=estado["r"]))
    m.clock.fast_forward(34*60000); m.wait_for_timeout(300); ok("a un minuto de vencer sigue esperando",m.is_visible("[data-ps-main]"))
    m.route("**/api/book/status*",lambda r:r.fulfill(json={"status":"pagada","paid":True,"left":0}) if m.evaluate("Date.now()")>=0 else r.abort())
    m.clock.fast_forward(70000); m.wait_for_timeout(500); ok("pagó en el último segundo: ve la confirmación",m.is_visible("[data-ps-done]") and not m.is_visible("[data-ps-over]"))

    m=reservar(reloj=True); m.route("**/api/book/status*",lambda r:r.fulfill(json={"status":"vencida","paid":False,"left":0}) if estado.get("fin") else r.abort())
    m.clock.fast_forward(34*60000); estado["fin"]=1; m.clock.fast_forward(120000); m.wait_for_timeout(500); ok("no pagó: dice que venció",m.is_visible("[data-ps-over]"))
    ok("la reserva queda guardada por si el pago entra tarde",bool(m.evaluate("localStorage.getItem('gv_pix_pend')")))
    m.unroute("**/api/book/status*"); g("/__pay"); m.reload(); m.wait_for_timeout(800); m.clock.fast_forward(3000); m.wait_for_timeout(600); ok("vuelve a la ficha y el pago figura",m.is_visible("[data-ps-done]"))

    for pre in ["","/es"]:
        m=reservar(pre); m.keyboard.press("Escape"); m.wait_for_timeout(500); ok(f"Escape{pre}: cierra el Pix y deja a la vista la reserva",m.is_visible("[data-release]") and not m.is_visible("[data-ps-main]")); m.route("**/api/book/cancel",lambda r:r.abort())
        rel=m.locator("[data-release]"); rel.scroll_into_view_if_needed(); rel.click(); m.wait_for_timeout(500); t=m.inner_text("[data-booking]")
        ok(f"liberar sin conexión{pre}: avisa y no dice 'cancelada'",bool(re.search("Não conseguimos cancelar|No pudimos cancelar",t)) and rel.is_visible())
        m.unroute("**/api/book/cancel"); rel.click(); m.wait_for_timeout(700); ok(f"con conexión{pre}: cancela",not rel.is_visible())
    b.close()
print("\nTodo OK" if not malas else "\nFallaron: "+" · ".join(malas)); raise SystemExit(bool(malas))
