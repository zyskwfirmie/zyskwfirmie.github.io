"use strict";
// Test kopii zapasowych + plan 3-2-1-1 – wszystko w przeglądarce.
const B_LOCS = [
  { id: "pc", l: "Komputery i laptopy pracowników", d: "pliki na dyskach, pulpit, dokumenty" },
  { id: "srv", l: "Serwer lub dysk sieciowy (NAS) w firmie", d: "wspólne foldery, skany, archiwum" },
  { id: "app", l: "Program zainstalowany w firmie", d: "np. księgowy, kadrowy, magazynowy, sprzedażowy – baza na komputerze lub serwerze" },
  { id: "m365", l: "Microsoft 365 lub Google Workspace", d: "poczta, OneDrive / Dysk Google, SharePoint, Teams" },
  { id: "saas", l: "Programy w przeglądarce", d: "np. fakturowanie online, CRM, sklep internetowy" },
  { id: "www", l: "Strona internetowa lub sklep na własnym hostingu", d: "pliki i baza danych strony" },
  { id: "phone", l: "Telefony służbowe", d: "kontakty, zdjęcia dokumentów, wiadomości" },
];
const B_Q = [
  { id: 1, sev: 3, s: "Kopie robią się automatycznie", q: "Czy kopie ważnych danych powstają automatycznie, bez pamiętania o nich?",
    why: "Kopie robione „gdy ktoś pamięta” zwykle są sprzed tygodni albo miesięcy.",
    fix: "Ustaw kopię według harmonogramu (np. codziennie po pracy) i powiadomienie mailem, gdy się nie uda." },
  { id: 2, sev: 3, s: "Kopia odłączona od sieci", q: "Czy jedna kopia jest odłączona od sieci albo ma blokadę usuwania (np. dysk USB podłączany tylko na czas kopii, kopia niezmienialna)?",
    why: "Wirus szyfrujący (ransomware) szyfruje wszystko, co widzi – także dysk podłączony na stałe i folder sieciowy z kopią.",
    fix: "Najprościej: dwa dyski zewnętrzne używane na zmianę – jeden podłączony na czas kopii, drugi odłączony i najlepiej poza biurem. Alternatywa: kopia w chmurze lub na NAS z blokadą usuwania (niezmienialne migawki)." },
  { id: 3, sev: 3, s: "Kopia poza firmą", q: "Czy jedna kopia jest przechowywana poza budynkiem firmy (inny adres albo usługa kopii w chmurze)?",
    why: "Pożar, zalanie albo kradzież niszczą jednocześnie komputery i kopie leżące obok nich.",
    fix: "Zabieraj zaszyfrowany dysk z kopią do innego miejsca albo dodaj kopię do usługi chmurowej przeznaczonej do kopii zapasowych." },
  { id: 4, sev: 3, s: "Test odtworzenia w ostatnich 6 miesiącach", q: "Czy w ostatnich 6 miesiącach ktoś sprawdził, że z kopii da się naprawdę odtworzyć dane?",
    why: "Kopia, której nikt nie sprawdził, często okazuje się pusta, niepełna albo bez hasła do odczytu – a wychodzi to dopiero przy awarii.",
    fix: "Raz na kwartał odtwórz kilka losowych plików i – jeśli masz program z bazą danych – całą bazę na innym komputerze. Zapisz datę i wynik." },
  { id: 5, sev: 2, s: "Kopia poczty i plików z chmury", q: "Czy poczta i pliki z Microsoft 365 / Google mają osobną kopię (poza samą usługą)?", loc: "m365",
    why: "Dostawca chroni przed awarią swoich serwerów, ale nie przed pomyłką, atakiem czy odejściem pracownika – usunięte elementy przechowuje zwykle tylko 14–30 dni.",
    fix: "Dodaj usługę kopii dla Microsoft 365 / Google Workspace albo przynajmniej regularny eksport najważniejszych skrzynek i folderów." },
  { id: 6, sev: 2, s: "Baza programu w kopii", q: "Czy baza programu zainstalowanego w firmie (np. księgowego) jest w kopii – i czy kopia nie leży na tym samym dysku?", loc: "app",
    why: "Programy często robią kopię bazy domyślnie na ten sam komputer. Awaria dysku zabiera wtedy i bazę, i kopię.",
    fix: "Sprawdź w ustawieniach programu, gdzie zapisuje kopię, i dołącz ten folder do kopii na dysku zewnętrznym i poza firmą." },
  { id: 7, sev: 2, s: "Pliki nie tylko na pulpicie", q: "Czy pracownicy zapisują pliki w miejscu objętym kopią (serwer, OneDrive, Dysk Google), a nie tylko na pulpicie laptopa?", loc: "pc",
    why: "Pliki tylko na laptopie znikają razem z laptopem – po kradzieży, zalaniu albo awarii dysku.",
    fix: "Ustal jedno miejsce na pliki firmowe i włącz przekierowanie folderów Pulpit i Dokumenty do OneDrive lub na serwer." },
  { id: 8, sev: 2, s: "Kopie zaszyfrowane", q: "Czy kopie – szczególnie na dyskach wynoszonych z firmy – są zaszyfrowane?",
    why: "Zgubiony niezaszyfrowany dysk z kopią to wyciek wszystkich danych firmy i klientów (także w rozumieniu RODO).",
    fix: "Włącz szyfrowanie w programie do kopii albo szyfrowanie całego dysku (np. BitLocker). Hasło przechowuj w bezpiecznym miejscu – bez niego kopia jest bezużyteczna." },
  { id: 9, sev: 2, s: "Wiadomo, kto odpowiada za kopie", q: "Czy wiadomo, kto odpowiada za kopie i kto dostaje informację, gdy kopia się nie wykona?",
    why: "Gdy „wszyscy” odpowiadają za kopie, nikt nie zauważa, że od miesięcy się nie robią.",
    fix: "Wyznacz osobę (i zastępcę), ustaw powiadomienia o błędach i zapisz to w planie kopii." },
  { id: 10, sev: 1, s: "Wiadomo, ile trwa powrót do pracy", q: "Czy wiesz, ile czasu zajęłoby przywrócenie pracy po awarii najważniejszego komputera lub serwera?",
    why: "Kopia danych to jedno – trzeba też mieć na czym je odtworzyć i wiedzieć, w jakiej kolejności.",
    fix: "Spisz kolejność: co musi działać pierwszego dnia (np. poczta, faktury), na jakim sprzęcie to odtworzysz i gdzie są instalatory oraz klucze licencyjne." },
  { id: 11, sev: 1, s: "Kopia strony lub sklepu", q: "Czy masz własną kopię strony lub sklepu (plików i bazy), a nie tylko kopię u firmy hostingowej?", loc: "www",
    why: "Kopie hostingu bywają krótkie i znikają razem z kontem – np. po nieopłaconej fakturze albo włamaniu.",
    fix: "Raz w miesiącu pobierz kopię plików i bazy strony (wiele paneli hostingu ma przycisk „pobierz kopię”) i dołącz ją do kopii firmowych." },
];
const SEV_L = { 3: "Pilne", 2: "Ważne", 1: "Porządkowe" };
const PLAN = {
  pc: ["Pliki z komputerów", "codziennie", "OneDrive / serwer / NAS", "dysk zewnętrzny na zmianę (odłączany) lub kopia w chmurze z blokadą usuwania"],
  srv: ["Serwer / NAS", "codziennie", "drugi dysk lub drugi NAS", "dysk odłączany zabierany poza firmę albo kopia w chmurze; na NAS włączone migawki (snapshoty)"],
  app: ["Baza programu w firmie", "codziennie po pracy", "folder kopii na serwerze / NAS (nie ten sam dysk)", "dysk odłączany poza firmą + test odtworzenia bazy co kwartał"],
  m365: ["Poczta i pliki w chmurze", "codziennie (automatycznie)", "usługa kopii dla Microsoft 365 / Google", "okresowy eksport najważniejszych skrzynek na dysk odłączany"],
  saas: ["Programy w przeglądarce", "co miesiąc", "eksport danych z programu (np. faktury, klienci) do pliku", "eksport dołączony do kopii firmowych"],
  www: ["Strona / sklep", "co miesiąc i przed każdą zmianą", "kopia pobrana z panelu hostingu", "kopia na dysku odłączanym"],
  phone: ["Telefony służbowe", "automatycznie", "kopia konta (kontakty, zdjęcia) w usłudze firmowej", "zdjęcia dokumentów przenoszone do folderu firmowego"],
};
const $ = (id) => document.getElementById(id);
$("bLocs").innerHTML = B_LOCS.map((x) => `<label class="checkline"><input type="checkbox" value="${x.id}"><span><b>${x.l}</b><small>${x.d}</small></span></label>`).join("");
const locs = () => [...document.querySelectorAll("#bLocs input:checked")].map((i) => i.value);
function renderQ() {
  const L = locs();
  const keep = {}; document.querySelectorAll("#bQuestions input:checked").forEach((i) => { keep[i.name] = i.value; });
  $("bQuestions").innerHTML = B_Q.filter((x) => !x.loc || L.includes(x.loc)).map((x, n) => `
  <fieldset class="secq"><legend><span class="qn">${n + 1}.</span> ${x.q}</legend>
    ${["T", "N", "W"].map((v) => `<label><input type="radio" name="b${x.id}" value="${v}"${keep["b" + x.id] === v ? " checked" : ""}> ${{ T: "Tak", N: "Nie", W: "Nie wiem" }[v]}</label>`).join("")}
  </fieldset>`).join("");
}
document.getElementById("bLocs").addEventListener("change", renderQ);
renderQ();
let last = null;
function result() {
  const L = locs();
  const qs = B_Q.filter((x) => !x.loc || L.includes(x.loc));
  const ans = {}; qs.forEach((x) => { ans[x.id] = (document.querySelector(`input[name=b${x.id}]:checked`) || {}).value || ""; });
  const unanswered = qs.filter((x) => !ans[x.id]).length;
  const ok = qs.filter((x) => ans[x.id] === "T").length;
  const bad = qs.filter((x) => ans[x.id] !== "T").sort((a, b) => b.sev - a.sev);
  const crit = bad.filter((x) => x.sev === 3).length;
  last = { L, ans };
  $("bScore").textContent = `${ok} z ${qs.length}`;
  $("bSummary").textContent = (unanswered ? `Bez odpowiedzi: ${unanswered} – traktujemy je jak „Nie wiem”. ` : "") +
    (crit ? `${crit} ${crit === 1 ? "pilna sprawa" : "pilne sprawy"} – od nich warto zacząć.` : bad.length ? "Podstawy są – zostały sprawy porządkowe." : "Kopie wyglądają na dobrze zorganizowane. Pamiętaj o regularnym teście odtworzenia.");
  $("bList").innerHTML = bad.map((x) => `<li class="sev${x.sev}"><span class="tag">${SEV_L[x.sev]}${ans[x.id] === "W" ? " · nie wiesz" : ""}</span><b>${esc(x.s)}</b>${esc(x.why)}<span class="tip"><b>Co zrobić:</b> ${esc(x.fix)}</span></li>`).join("");
  const rows = (L.length ? L : ["pc"]).map((id) => PLAN[id]);
  $("bPlan").innerHTML = `<thead><tr><th>Dane</th><th>Jak często</th><th>Kopia 1 (w firmie)</th><th>Kopia 2 (poza firmą / odłączona)</th><th>Kto odpowiada</th></tr></thead><tbody>` +
    rows.map((r) => `<tr><td data-label="Dane"><b>${r[0]}</b></td><td data-label="Jak często">${r[1]}</td><td data-label="Kopia 1">${r[2]}</td><td data-label="Kopia 2">${r[3]}</td><td data-label="Kto odpowiada" class="blank">……………</td></tr>`).join("") +
    `<tr><td data-label="Dane"><b>Test odtworzenia</b></td><td data-label="Jak często">co kwartał</td><td data-label="Kopia 1">kilka losowych plików</td><td data-label="Kopia 2">cała baza programu na innym komputerze</td><td data-label="Kto odpowiada" class="blank">……………</td></tr></tbody>`;
  $("bResult").classList.add("show");
  $("bResult").scrollIntoView({ behavior: "smooth", block: "start" });
  track("backup");
}
$("bCalc").addEventListener("click", result);
$("bPrint").addEventListener("click", () => window.print());
const SUBJ = "Wycena: plan kopii zapasowych – ZyskWFirmie";
function body() {
  const names = Object.fromEntries(B_LOCS.map((x) => [x.id, x.l]));
  const A = { T: "Tak", N: "Nie", W: "Nie wiem", "": "brak odpowiedzi" };
  return "Dzień dobry,\nproszę o wycenę planu kopii zapasowych dla mojej firmy.\n\nGdzie są dane:\n" +
    last.L.map((l) => "- " + names[l]).join("\n") + "\n\nOdpowiedzi:\n" +
    B_Q.filter((x) => x.id in last.ans).map((x) => `- ${x.s}: ${A[last.ans[x.id]]}`).join("\n") +
    "\n\n---KOPIE---\n" + JSON.stringify({ v: 1, l: last.L, a: last.ans }) + "\n---KONIEC---\n\nWysyłając tę wiadomość zgadzam się na wykorzystanie powyższych danych do przygotowania planu.";
}
const bMsg = (c, t) => { const m = $("bMsg"); m.className = `msg show ${c}`; m.textContent = t; };
$("bSend").addEventListener("click", () => { if (!last) return; track("backup_send"); location.href = `mailto:kontakt@zyskwfirmie.pl?subject=${encodeURIComponent(SUBJ)}&body=${encodeURIComponent(body())}`; });
$("bCopy").addEventListener("click", async () => {
  if (!last) return;
  try { await navigator.clipboard.writeText(body()); track("backup_send"); bMsg("ok", "Skopiowano. Wklej do nowej wiadomości na kontakt@zyskwfirmie.pl, temat: „" + SUBJ + "”."); }
  catch { bMsg("warn", "Nie udało się skopiować – napisz na kontakt@zyskwfirmie.pl."); }
});
