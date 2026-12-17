# Wstawia wspólny nagłówek/stopkę/head do stron (znaczniki <!--HEAD-->, <!--HEADER:x-->, <!--FOOTER-->)
# oraz dane strukturalne dla wyszukiwarek (<!--LD-->: organizacja, okruszki, usługi, FAQ z sekcji <details>).
# Uruchom po zmianie plików w _szablon lub pytań FAQ:  python build.py
import re, pathlib, json, html as _html
root = pathlib.Path(__file__).parent
part = lambda n: (root / "_szablon" / n).read_text(encoding="utf-8").rstrip("\n")
H, F, HD = part("header.html"), part("footer.html"), part("head.html")

SITE = "https://zyskwfirmie.pl/"
ORG = {"@type": "Organization", "@id": SITE + "#org", "name": "ZyskWFirmie", "alternateName": ["Zysk w firmie", "zyskwfirmie.pl"],
       "url": SITE, "logo": SITE + "favicon.svg", "email": "kontakt@zyskwfirmie.pl"}
SERVICES = ["Przegląd bezpieczeństwa Microsoft 365 z raportem PDF", "Wdrożenie zabezpieczeń Microsoft 365 (MFA, konta, uprawnienia)",
            "Stała opieka IT i Microsoft 365", "Ustawienie SPF, DKIM i DMARC dla domeny", "KSeF od strony technicznej – 250 zł",
            "Kopie zapasowe komputerów i Microsoft 365", "Domena, poczta firmowa i strona-wizytówka", "Chmura AWS, Terraform i automatyzacja"]
SERVICE = {"@type": "ProfessionalService", "@id": SITE + "uslugi.html#service", "name": "ZyskWFirmie – usługi IT dla małych firm",
           "url": SITE + "uslugi.html", "email": "kontakt@zyskwfirmie.pl", "image": SITE + "og.png", "parentOrganization": {"@id": SITE + "#org"},
           "description": "Zdalna pomoc IT dla małych firm w całej Polsce: przegląd i wdrożenie bezpieczeństwa Microsoft 365, stała opieka IT, SPF/DKIM/DMARC, KSeF od strony technicznej, kopie zapasowe, domena i poczta firmowa. Na miejscu w Lublinie i okolicach.",
           "areaServed": [{"@type": "Country", "name": "Polska"}, {"@type": "City", "name": "Lublin"}],
           "knowsAbout": ["Microsoft 365", "bezpieczeństwo IT", "MFA", "SPF", "DKIM", "DMARC", "KSeF", "kopie zapasowe", "AWS", "Terraform"],
           "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Usługi IT",
                               "itemListElement": [{"@type": "Offer", "itemOffered": {"@type": "Service", "name": n}} for n in SERVICES]}}

def _txt(x): return re.sub(r"\s+", " ", _html.unescape(re.sub(r"<[^>]+>", "", x))).strip()

def jsonld(path, s):
    g = [ORG]
    if path == "index.html":
        g.append({"@type": "WebSite", "@id": SITE + "#web", "name": "ZyskWFirmie", "alternateName": "Zysk w firmie",
                  "url": SITE, "inLanguage": "pl-PL", "publisher": {"@id": SITE + "#org"}})
    else:
        m = re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S)
        g.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "ZyskWFirmie", "item": SITE},
            {"@type": "ListItem", "position": 2, "name": _txt(m.group(1)) if m else path, "item": SITE + path}]})
    if path in ("uslugi.html", "zgloszenie.html"):
        g.append(SERVICE)
    qa = re.findall(r"<details><summary>(.*?)</summary><p>(.*?)</p></details>", s, re.S)
    if qa:
        g.append({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": _txt(q),
                  "acceptedAnswer": {"@type": "Answer", "text": _txt(a)}} for q, a in qa]})
    d = json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return '<script type="application/ld+json">' + d + "</script>"

for p in ["index.html", "aplikacja.html", "pakiet-m365.html", "bezpieczenstwo.html", "checklisty.html", "szablony.html", "kopie-zapasowe.html", "przelew.html", "teczka.html", "terminy.html", "podroz.html", "zgloszenie.html", "oszustwa.html", "ksef.html", "ksef-ksiegowa.html", "domena.html", "strona.html", "auto.html", "rolnicy.html", "agroturystyka.html", "uslugi.html"]:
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
    ld = "<!--LD-->\n" + jsonld(p, s) + "\n<!--/LD-->"
    if "<!--LD-->" in s: s = re.sub(r"<!--LD-->.*?<!--/LD-->", lambda m: ld, s, flags=re.S)
    else: s = s.replace("</head>", ld + "\n</head>", 1)
    f.write_text(s, encoding="utf-8"); print("ok", p)
