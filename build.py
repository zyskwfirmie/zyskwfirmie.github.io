# Wstawia wspólny nagłówek/stopkę/head do stron (znaczniki <!--HEAD-->, <!--HEADER:x-->, <!--FOOTER-->).
# Uruchom po zmianie plików w _szablon:  python build.py
import re, pathlib
root = pathlib.Path(__file__).parent
part = lambda n: (root / "_szablon" / n).read_text(encoding="utf-8").rstrip("\n")
H, F, HD = part("header.html"), part("footer.html"), part("head.html")
for p in ["index.html", "pakiet-m365.html", "bezpieczenstwo.html", "checklisty.html", "szablony.html", "kopie-zapasowe.html", "przelew.html", "teczka.html", "terminy.html", "podroz.html", "zgloszenie.html", "oszustwa.html", "ksef.html", "domena.html", "strona.html", "auto.html", "rolnicy.html", "uslugi.html"]:
    f = root / p
    if not f.exists(): continue
    s = f.read_text(encoding="utf-8")
    s = re.sub(r"<!--HEAD-->.*?<!--/HEAD-->", lambda m: "<!--HEAD-->\n" + HD + "\n<!--/HEAD-->", s, flags=re.S)
    def hdr(m):
        page = m.group(1)
        h = H.replace(f'data-p="{page}"', f'data-p="{page}" aria-current="page"')
        return f"<!--HEADER:{page}-->\n" + h + "\n<!--/HEADER-->"
    s = re.sub(r"<!--HEADER:(\w+)-->.*?<!--/HEADER-->", hdr, s, flags=re.S)
    s = re.sub(r"<!--FOOTER-->.*?<!--/FOOTER-->", lambda m: "<!--FOOTER-->\n" + F + "\n<!--/FOOTER-->", s, flags=re.S)
    f.write_text(s, encoding="utf-8"); print("ok", p)
