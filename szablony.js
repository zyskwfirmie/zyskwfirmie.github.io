"use strict";
// Generator pism – wszystko w przeglądarce. Dane formularza zapamiętane w localStorage (tylko na tym urządzeniu).
const F = ["fFirma", "fAdres", "fNip", "fOsoba", "fMiejsce", "fDost", "fDostAdres", "fUmowa", "fUsluga", "fKoniec", "fIleTeraz", "fIlePo", "fPakiet", "fCena", "fKonk"];
const KEY = "zwf_tpl_v1";
const el = (id) => document.getElementById(id);
const v = (id) => el(id).value.trim();
const ph = (id, label) => v(id) || `[${label}]`;
const WHEN = {
  wypowiedzenie: "Gdy rezygnujesz z usługi całkowicie. Wyślij z wyprzedzeniem równym okresowi wypowiedzenia.",
  licencje: "Gdy płacisz za więcej kont niż potrzeba albo chcesz tańszy pakiet. Przy umowie rocznej wyślij przed odnowieniem.",
  autoodnowienie: "Gdy umowa odnawia się sama, a Ty chcesz zdecydować później. Chroni przed kolejnym rokiem „z automatu”.",
  oferta: "Zanim wypowiesz – dostawcy często obniżają cenę, gdy wiedzą, że klient może odejść.",
  zestawienie: "Gdy nie wiesz, za co dokładnie płacisz: lista numerów, kart, licencji i usług dodatkowych.",
};
function datePL(iso) { if (!iso) return ""; const [y, m, d] = iso.split("-"); return `${d}.${m}.${y}`; }
function header() {
  const today = new Date().toLocaleDateString("pl-PL");
  const nadawca = [ph("fFirma", "nazwa firmy"), ph("fAdres", "adres firmy"), "NIP: " + ph("fNip", "NIP")].join("\n");
  const odbiorca = [ph("fDost", "nazwa dostawcy"), v("fDostAdres")].filter(Boolean).join("\n");
  return `${ph("fMiejsce", "miejscowość")}, ${today}\n\n${nadawca}\n\nDo:\n${odbiorca}\n\n`;
}
const ref = () => `Dotyczy: umowy nr ${ph("fUmowa", "numer umowy / klienta")} – ${ph("fUsluga", "usługa")}`;
const sign = () => `\n\nZ poważaniem\n\n\n…………………………………\n${ph("fOsoba", "imię, nazwisko, stanowisko")}`;
const TPL = {
  wypowiedzenie: () => `${header()}${ref()}\n\nWYPOWIEDZENIE UMOWY\n\nNiniejszym wypowiadam umowę nr ${ph("fUmowa", "numer umowy")} dotyczącą usługi ${ph("fUsluga", "usługa")}` +
    (v("fKoniec") ? ` ze skutkiem na dzień ${datePL(v("fKoniec"))}, zgodnie z warunkami umowy.` : ` z zachowaniem okresu wypowiedzenia przewidzianego w umowie.`) +
    `\n\nProszę o:\n1) pisemne potwierdzenie przyjęcia wypowiedzenia ze wskazaniem dnia rozwiązania umowy,\n2) informację o ewentualnych zaległych lub końcowych należnościach,\n3) informację, do kiedy i w jaki sposób mogę pobrać dane przechowywane w usłudze.\n\nJednocześnie nie wyrażam zgody na automatyczne przedłużenie umowy ani na zawarcie umowy na kolejny okres.${sign()}`,
  licencje: () => `${header()}${ref()}\n\nZMIANA LICZBY LICENCJI / PAKIETU\n\nZwracam się z prośbą o zmniejszenie liczby licencji usługi ${ph("fUsluga", "usługa")}` +
    (v("fIleTeraz") || v("fIlePo") ? ` z ${ph("fIleTeraz", "obecna liczba")} do ${ph("fIlePo", "nowa liczba")}` : "") + "." +
    (v("fPakiet") ? `\n\nProszę również o zmianę pakietu na: ${v("fPakiet")}.` : "") +
    `\n\nProszę o wprowadzenie zmiany w najbliższym możliwym terminie, a jeśli warunki umowy na to nie pozwalają – ze skutkiem na dzień najbliższego odnowienia${v("fKoniec") ? ` (${datePL(v("fKoniec"))})` : ""}. Proszę o potwierdzenie daty zmiany i nowej kwoty miesięcznej.\n\nNie wyrażam zgody na odnowienie umowy na dotychczasową liczbę licencji.${sign()}`,
  autoodnowienie: () => `${header()}${ref()}\n\nREZYGNACJA Z AUTOMATYCZNEGO PRZEDŁUŻENIA\n\nInformuję, że nie wyrażam zgody na automatyczne przedłużenie umowy nr ${ph("fUmowa", "numer umowy")} na kolejny okres` +
    (v("fKoniec") ? ` po dniu ${datePL(v("fKoniec"))}` : "") + `.\n\nO ewentualnej kontynuacji współpracy zdecyduję po otrzymaniu aktualnej oferty. Proszę o jej przesłanie najpóźniej 30 dni przed końcem obecnego okresu umowy oraz o pisemne potwierdzenie otrzymania niniejszego pisma.${sign()}`,
  oferta: () => `${header()}${ref()}\n\nPROŚBA O OFERTĘ NA DALSZĄ WSPÓŁPRACĘ\n\nJesteśmy Państwa klientem w zakresie usługi ${ph("fUsluga", "usługa")}` +
    (v("fCena") ? `, za którą obecnie płacimy ${v("fCena")} zł miesięcznie` : "") +
    `. W związku z przeglądem kosztów w firmie analizujemy oferty innych dostawców` + (v("fKonk") ? ` (np. ${v("fKonk")})` : "") +
    `.\n\nChcielibyśmy kontynuować współpracę, dlatego prosimy o przedstawienie oferty dla stałego klienta: obniżenia ceny, korzystniejszego pakietu lub rabatu przy przedłużeniu umowy. Prosimy także o informację, czy płacimy za usługi lub pakiety, z których nie korzystamy.\n\nOfertę prosimy przesłać w ciągu 14 dni. Brak odpowiedzi potraktujemy jako brak możliwości zmiany warunków.${sign()}`,
  zestawienie: () => `${header()}${ref()}\n\nPROŚBA O ZESTAWIENIE USŁUG\n\nProszę o przesłanie aktualnego zestawienia wszystkich usług aktywnych na naszym koncie, w szczególności:\n1) listy numerów / kart / licencji / kont użytkowników wraz z ich kosztem miesięcznym,\n2) usług dodatkowych i pakietów płatnych osobno,\n3) dat zakończenia umów i okresów wypowiedzenia dla każdej pozycji,\n4) ewentualnych opłat za wcześniejsze zakończenie lub zmianę umowy.\n\nZestawienie posłuży do uporządkowania kosztów w firmie. Proszę o odpowiedź w ciągu 14 dni.${sign()}`,
};
let cur = new URLSearchParams(location.search).get("t");
if (!TPL[cur]) cur = "wypowiedzenie";
function render() {
  document.querySelectorAll("#tplTabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === cur)));
  document.querySelectorAll("[data-for]").forEach((d) => d.classList.toggle("hidden", !d.dataset.for.split(" ").includes(cur)));
  el("tplWhen").textContent = "Kiedy: " + WHEN[cur];
  el("letter").textContent = TPL[cur]();
}
try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); F.forEach((id) => { if (s[id]) el(id).value = s[id]; }); } catch {}
F.forEach((id) => el(id).addEventListener("input", () => {
  render();
  try { const s = {}; F.forEach((k) => { s[k] = el(k).value; }); localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}));
document.querySelectorAll("#tplTabs button").forEach((b) => b.addEventListener("click", () => { cur = b.dataset.t; history.replaceState(null, "", "?t=" + cur); render(); }));
const msg = (c, t) => { const m = el("tMsg"); m.className = `msg show no-print ${c}`; m.textContent = t; };
el("tCopy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(el("letter").textContent); msg("ok", "Skopiowano – wklej do maila (Ctrl+V). Jeśli w treści zostały pola w [nawiasach], uzupełnij je."); track("template"); }
  catch { msg("warn", "Nie udało się skopiować automatycznie – zaznacz tekst pisma i skopiuj ręcznie."); }
});
el("tPrint").addEventListener("click", () => { track("template"); window.print(); });
el("tClear").addEventListener("click", () => { F.forEach((id) => { el(id).value = ""; }); try { localStorage.removeItem(KEY); } catch {} render(); });
document.getElementById("tplForm").addEventListener("submit", (e) => e.preventDefault());
render();
