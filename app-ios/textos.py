# Textos de la app de iPhone: salen de los de Android (una sola fuente) más los propios de iOS. Uso: python3 textos.py
import re, xml.etree.ElementTree as ET
from pathlib import Path
aca = Path(__file__).parent; res = aca.parent / "app-android/app/src/main/res"
PROPIOS = {
    "pt": {"guardar_fecha": "Salvar a data"},
    "es": {"guardar_fecha": "Guardar la fecha"},
    "en": {"guardar_fecha": "Save date"},
}
SISTEMA = {
    "pt": {"NSCalendarsUsageDescription": "Para colocar o seu passeio no calendário.", "tango": "Shows de tango", "favoritos": "Favoritos", "viaje": "Minha viagem"},
    "es": {"NSCalendarsUsageDescription": "Para poner tu paseo en el calendario.", "tango": "Shows de tango", "favoritos": "Favoritos", "viaje": "Mi viaje"},
    "en": {"NSCalendarsUsageDescription": "To add your tour to the calendar.", "tango": "Tango shows", "favoritos": "Favorites", "viaje": "My trip"},
}
NO = {"app_name", "asset_statements", "launcher_name", "ruta", "idioma_actual"}

def leer(carpeta):
    d = {}
    for x in ET.parse(res / carpeta / "textos.xml").getroot():
        if x.tag == "string": d[x.get("name")] = x.text or ""
        if x.tag == "plurals":
            for i in x: d[f"{x.get('name')}_{i.get('quantity')}"] = i.text or ""
    return d
def pasar(s):
    s = s.replace("\\'", "'").replace('\\"', '"').replace("\\n", "\n")
    return re.sub(r"%(\d\$)?s", lambda m: f"%{m[1] or ''}@", s)
def escribir(p, d):
    p.parent.mkdir(parents=True, exist_ok=True); e = lambda s: s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")
    p.write_text("/* Generado por textos.py */\n" + "".join(f'"{k}" = "{e(v)}";\n' for k, v in sorted(d.items())), encoding="utf8")

base = leer("values")
for idioma, carpeta in (("pt", "values-pt"), ("es", "values-es"), ("en", "values")):
    d = {k: pasar(v) for k, v in {**base, **leer(carpeta), **PROPIOS[idioma]}.items() if k not in NO}
    escribir(aca / f"Textos/{idioma}.lproj/Localizable.strings", d); escribir(aca / f"Textos/{idioma}.lproj/InfoPlist.strings", SISTEMA[idioma])
usados = {k for f in (aca / "Fuentes").glob("*.swift") for k in re.findall(r'(?:\bL|Encabezado)\("(\w+)"', f.read_text())}
faltan = usados - set(d); assert not faltan, f"faltan textos: {faltan}"
print(len(d), "textos en 3 idiomas")
