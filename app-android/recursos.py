# Genera las letras (las mismas de la web) y los íconos de los menús. Uso: python3 recursos.py <carpeta de @material-symbols/svg-400>
# Letras: Besley y Familjen Grotesk (licencia OFL). Íconos: Material Symbols de Google (licencia Apache 2.0).
import re, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
aca = Path(__file__).parent; res = aca / "app/src/main/res"; web = aca.parent / "gasparotto-astro/public/assets/fonts"
for origen, peso, nombre in (("besley-latin-wght-normal", 700, "besley_negrita"), ("familjen-grotesk-latin-wght-normal", 500, "familjen_media"), ("familjen-grotesk-latin-wght-normal", 600, "familjen_semi")):
    f = instantiateVariableFont(TTFont(web / f"{origen}.woff2"), {"wght": peso}); f.flavor = None; f.save(res / f"font/{nombre}.ttf")
svg = Path(sys.argv[1]) / "rounded"
for nombre, archivo in {"inicio": "home", "inicio_lleno": "home-fill", "paseos": "explore", "paseos_lleno": "explore-fill", "tango": "music_note", "tango_lleno": "music_note-fill", "favorito": "favorite", "favorito_lleno": "favorite-fill",
        "mas": "menu", "volver": "arrow_back", "compartir": "share", "buscar": "search", "notas": "article", "idioma": "translate", "moneda": "payments", "privacidad": "shield", "sin_conexion": "wifi_off",
        "traslado": "airport_shuttle", "sigue": "chevron_right", "viaje": "luggage", "viaje_lleno": "luggage-fill", "calendario": "event", "lugar": "location_on", "aviso": "flight-fill", "campana": "notifications", "voucher": "confirmation_number"}.items():
    d = re.search(r'<path d="([^"]+)"', (svg / f"{archivo}.svg").read_text()).group(1)
    (res / f"drawable/ic_{nombre}.xml").write_text(f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="960" android:viewportHeight="960">\n    <group android:translateY="960"><path android:fillColor="#FF000000" android:pathData="{d}" /></group>\n</vector>\n')
for n in ("inicio", "paseos", "favorito", "viaje"):
    (res / f"drawable/nav_{n}.xml").write_text(f'<selector xmlns:android="http://schemas.android.com/apk/res/android">\n    <item android:state_checked="true" android:drawable="@drawable/ic_{n}_lleno" />\n    <item android:drawable="@drawable/ic_{n}" />\n</selector>\n')
