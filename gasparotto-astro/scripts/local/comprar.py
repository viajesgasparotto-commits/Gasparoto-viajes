import os, tempfile
from playwright.sync_api import sync_playwright
import urllib.request,sys
O="http://localhost:8788"; D=tempfile.mkdtemp(prefix="compra-")+"/"
def g(p): urllib.request.urlopen(O+p).read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"),args=["--no-sandbox"])
    def page(w,h,touch=False):
        c=b.new_context(viewport={"width":w,"height":h},has_touch=touch,is_mobile=touch); c.route("**/*",lambda r:(r.continue_() if "localhost" in r.request.url else r.abort())); pg=c.new_page()
        pg.on("pageerror",lambda e:print("  JSERR",e)); return pg
    g("/__c?c=AR")
    m=page(390,844,True); m.goto(O+"/paquetes/city-tour-classico/"); m.wait_for_timeout(1500); m.screenshot(path=D+"m1.png")
    m.click(".gvh-buy [data-qday] >> nth=1"); m.wait_for_timeout(700); m.screenshot(path=D+"m2.png")
    m.click("[data-next-step]"); m.wait_for_timeout(500); m.screenshot(path=D+"m3.png")
    m.fill("#gv-name","Ana"); m.fill("#gv-phone","+55 11 99999-0000"); print("via visible",m.is_visible("[data-payvia]"),m.inner_text("[data-submit-l]"),m.inner_text("[data-step='2'] [data-ft-total]"))
    m.click("input[value=pix]"); m.wait_for_timeout(200); print("pix ->",m.inner_text("[data-submit-l]"),m.inner_text("[data-step='2'] [data-ft-total]")); m.screenshot(path=D+"m4.png")
    m.click("button[type=submit]"); m.wait_for_timeout(1200); print("hoja pix:",m.is_visible("[data-ps-main]")); m.screenshot(path=D+"m5.png")
    g("/__pay"); m.wait_for_timeout(5600); print("pagado:",m.is_visible("[data-ps-done]")); m.click("[data-ps-done] [data-ps-close]"); m.wait_for_timeout(500); print("after",m.is_visible("[data-after]")); m.eval_on_selector("[data-after]","e=>e.scrollIntoView({block:'end'})"); m.screenshot(path=D+"m6.png")
    # Segunda compra: el paseo sugerido abre con los datos ya cargados
    print("sugeridos:",m.eval_on_selector_all("[data-after] a","l=>l.map(a=>a.getAttribute('href'))")); m.click("[data-after] a >> nth=0"); m.wait_for_load_state(); m.wait_for_timeout(1500)
    print("precargado:",m.url.split("/")[-2],[m.input_value("#gv-name"),m.input_value("#gv-phone")],"tarjeta",m.inner_text(".gvs [data-q-n]") if m.locator(".gvs [data-q-n]").count() else "","form",m.evaluate("(document.querySelector('#gv-adults')||document.querySelector('#gv-pax')).value")); m.screenshot(path=D+"m7.png")
    d=page(1366,768); d.goto(O+"/paquetes/city-tour-classico/"); d.wait_for_timeout(1500); d.screenshot(path=D+"d1.png")
    d.click(".gvs [data-qday] >> nth=2"); d.wait_for_timeout(400); print("cta",d.inner_text("[data-q-cta]")); d.click("[data-q-cta]"); d.wait_for_timeout(700); print("paso2 directo",d.is_visible("[data-step='2']")); d.screenshot(path=D+"d2.png")
    d.fill("#gv-name","Ana"); d.fill("#gv-phone","+55 11 99999-0000"); d.click("input[value=mp]"); d.click("button[type=submit]"); d.wait_for_timeout(1000); print("mp btn",d.is_visible("[data-mp-btn]"),"pix btn",d.is_visible("[data-pay-btn]"))
    for s in ["palacio-tango","pacote-classico","senor-tango-2x1","transfer-sob-consulta"]:
        x=page(390,844,True); r=x.goto(O+f"/paquetes/{s}/"); x.wait_for_timeout(1300); print(s,r.status,"dias",x.locator(".gvh-buy [data-qday]").count())
        if x.locator(".gvh-buy [data-qday]").count(): x.click(".gvh-buy [data-qday] >> nth=0")
        else: x.click(".gvh-buy-cta")
        x.wait_for_timeout(900); x.screenshot(path=D+f"x-{s}.png")
        x.click("[data-next-step]"); x.wait_for_timeout(400); print("   sin completar -> paso2:",x.is_visible("[data-step='2']"), "tot", x.locator("[data-ft-total]").first.inner_text() if x.locator("[data-ft-total]").count() else None)
        if x.locator("[data-time]").count(): x.locator("[data-time]:visible").first.click(); x.click("[data-next-step]"); x.wait_for_timeout(300); print("   con horario -> paso2:",x.is_visible("[data-step='2']"))
        elif x.locator("[data-itt]").count(): x.select_option("[data-itt]",index=1); x.click("[data-next-step]"); x.wait_for_timeout(300); print("   con itinerario -> paso2:",x.is_visible("[data-step='2']"))
    # Precio por cantidad (transfer con valor total): el desglose tiene que decir lo mismo que el total, no multiplicar por persona.
    t=page(390,844,True); t.goto(O+"/paquetes/transfer-aep/"); t.wait_for_timeout(1300); t.click(".gvh-buy [data-qday] >> nth=0"); t.wait_for_timeout(500)
    br=t.inner_text("[data-sum-break]") if t.is_visible("[data-sum-break]") else t.evaluate("document.querySelector('[data-sum-break]').textContent"); tot=t.evaluate("document.querySelector('[data-sum-total]').textContent")
    print("transfer: desglose coincide con el total:", tot in br and "290" not in br, tot)
    e=page(390,844,True); g("/__c?c=BR"); e.goto(O+"/paquetes/city-tour-classico/"); e.wait_for_timeout(1300); e.click(".gvh-buy [data-qday] >> nth=0"); e.wait_for_timeout(400); e.click("[data-next-step]"); e.wait_for_timeout(300); print("BR:",e.is_checked("input[value=pix]"),e.inner_text("[data-submit-l]"),e.inner_text("[data-step='2'] [data-ft-total]"))

print("capturas en", D)
