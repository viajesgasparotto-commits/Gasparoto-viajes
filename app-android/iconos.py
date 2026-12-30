# Genera los íconos y la imagen de inicio a partir del logo de la web. Uso: python3 iconos.py (necesita Pillow).
from pathlib import Path
from PIL import Image, ImageDraw
aca = Path(__file__).parent; res = aca / "app/src/main/res"
logo = Image.open(aca.parent / "gasparotto-astro/public/assets/logo.png").convert("RGBA")
simbolo = logo.crop((92, 0, 414, 245))  # el globo con el avión, sin el nombre

def poner(lado, ancho, fondo=None, radio=0):
    im = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    if fondo:
        m = Image.new("L", (lado * 4, lado * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, lado * 4 - 1, lado * 4 - 1), radio * 4, fill=255)
        im.paste(Image.new("RGBA", (lado, lado), fondo), (0, 0), m.resize((lado, lado), Image.LANCZOS))
    s = simbolo.resize((ancho, round(ancho * simbolo.height / simbolo.width)), Image.LANCZOS)
    im.alpha_composite(s, ((lado - s.width) // 2, (lado - s.height) // 2)); return im

for d, k in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
    c = res / f"mipmap-{d}"; c.mkdir(parents=True, exist_ok=True)
    poner(round(108 * k), round(54 * k)).save(c / "ic_frente.png", optimize=True)          # Android 8 en adelante: zona segura de 66 dp
    poner(round(48 * k), round(36 * k), "#ffffff", round(10 * k)).save(c / "ic_launcher.png", optimize=True)
fondo = Image.new("RGBA", (720, 720), (255, 255, 255, 0)); fondo.alpha_composite(logo, ((720 - logo.width) // 2, (720 - logo.height) // 2))
(res / "drawable-nodpi").mkdir(exist_ok=True); fondo.save(res / "drawable-nodpi/splash.png", optimize=True)
poner(512, 400, "#ffffff").convert("RGB").save(aca / "icono-play-store.png", optimize=True)
