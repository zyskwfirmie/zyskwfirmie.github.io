# Ikony aplikacji z logo (favicon.svg). Uruchom po zmianie logo:  python _szablon/ikony.py
from PIL import Image, ImageDraw
import pathlib
OUT = pathlib.Path(__file__).parent.parent / "ikony"
G, S = "#0f7b5f", 4
def rys(px, pelna, skala):
    n = px * S; im = Image.new("RGBA", (n, n), G if pelna else (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if not pelna: d.rounded_rectangle((0, 0, n - 1, n - 1), n * 8 / 32, fill=G)
    P = lambda x, y: ((16 + (x - 16) * skala) * n / 32, (16 + (y - 16) * skala) * n / 32)
    w = 3 * skala * n / 32
    for linia in ([(7, 21), (13, 15), (17, 19), (25, 11)], [(19, 11), (25, 11), (25, 17)]):
        p = [P(*a) for a in linia]; d.line(p, fill="white", width=round(w))
        for x, y in p: d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill="white")
    return im.resize((px, px), Image.LANCZOS)
rys(192, False, 1).save(OUT / "ikona-192.png"); rys(512, False, 1).save(OUT / "ikona-512.png")
rys(512, True, .8).save(OUT / "ikona-maska-512.png"); rys(180, True, .9).convert("RGB").save(OUT / "apple-180.png")
