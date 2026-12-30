# Letras, íconos e imagen de arranque de la app de iPhone. Uso: python3 recursos.py (necesita Pillow y fontTools).
import json, re
from pathlib import Path
from fontTools.ttLib import TTFont
from PIL import Image
aca = Path(__file__).parent; web = aca.parent; res = web / "app-android/app/src/main/res"
(aca / "Recursos/Letras").mkdir(parents=True, exist_ok=True)
for archivo, familia, peso in (("besley_negrita", "GvBesley", "Bold"), ("familjen_media", "GvFamiljen", "Medium"), ("familjen_semi", "GvFamiljen", "SemiBold")):
    f = TTFont(res / f"font/{archivo}.ttf") # iOS elige la letra por su nombre interno: las tres venían como "Regular"
    for n in list(f["name"].names):
        v = {1: f"{familia} {peso}", 2: "Regular", 3: f"{familia}-{peso}", 4: f"{familia} {peso}", 6: f"{familia}-{peso}", 16: familia, 17: peso}.get(n.nameID)
        if v: f["name"].setName(v, n.nameID, n.platformID, n.platEncID, n.langID)
    f.save(aca / f"Recursos/Letras/{familia}-{peso}.ttf")
A = aca / "Recursos/Imagenes.xcassets"; info = {"info": {"author": "xcode", "version": 1}}
def guardar(p, d): p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps({**d, **info}, indent=2) + "\n")
guardar(A / "Contents.json", {})
logo = Image.open(web / "gasparotto-astro/public/assets/logo.png").convert("RGBA"); simbolo = logo.crop((92, 0, 414, 245)) # el globo con el avión, sin el nombre
def centro(lado, ancho, fondo):
    im = Image.new("RGBA", (lado, lado), fondo); s = simbolo.resize((ancho, round(ancho * simbolo.height / simbolo.width)), Image.LANCZOS); im.alpha_composite(s, ((lado - s.width) // 2, (lado - s.height) // 2)); return im
guardar(A / "AppIcon.appiconset/Contents.json", {"images": [{"filename": "icono.png", "idiom": "universal", "platform": "ios", "size": "1024x1024"}]})
centro(1024, 760, "#ffffff").convert("RGB").save(A / "AppIcon.appiconset/icono.png", optimize=True) # Apple no acepta transparencias
guardar(A / "Arranque.imageset/Contents.json", {"images": [{"filename": f"arranque@{k}x.png", "idiom": "universal", "scale": f"{k}x"} for k in (1, 2, 3)]})
for k in (1, 2, 3): centro(160 * k, 108 * k, (255, 255, 255, 0)).save(A / f"Arranque.imageset/arranque@{k}x.png", optimize=True)
x = (res / "drawable/ic_whatsapp.xml").read_text(); guardar(A / "WhatsApp.imageset/Contents.json", {"images": [{"filename": "whatsapp.svg", "idiom": "universal"}], "properties": {"preserves-vector-representation": True, "template-rendering-intent": "template"}})
(A / "WhatsApp.imageset/whatsapp.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' + "".join(f'<path d="{d}"/>' for d in re.findall(r'pathData="([^"]+)"', x)) + "</svg>\n")
print("listo")
