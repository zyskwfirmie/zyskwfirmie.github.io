"use strict";
// Teczka awaryjna firmy – wszystko w przeglądarce. Domyślnie NIC nie jest zapisywane.
// Zapis tylko po zaznaczeniu „Zapamiętaj” (localStorage) albo do pliku pobieranego przez użytkownika.
const KEY = "zwf_teczka_v1";
const $ = (id) => document.getElementById(id);
const ROLES = ["Osoba zaufana (dostaje teczkę)", "Wspólnik / zastępca", "Księgowa / biuro rachunkowe", "Zarządca sukcesyjny", "Pełnomocnik w banku", "Prawnik / notariusz", "Inna"];
const ACC_START = ["Bank – konto firmowe", "Poczta firmowa (Microsoft 365 / Google / inna)", "Domena i strona internetowa", "Program do faktur / księgowy", "KSeF (e-faktury)",
  "e-Urząd Skarbowy", "ZUS – eZUS (PUE)", "CEIDG / biznes.gov.pl", "Telefon firmowy i numer", "Menedżer haseł"];
const PAY_START = [["Składki ZUS", "do 20. dnia miesiąca"], ["VAT / PIT (jeśli dotyczy)", "do 20./25. dnia miesiąca"], ["Wynajem / leasing", ""]];
const QS = [
  { id: "zarzadca", jdg: true, q: "Czy w CEIDG jest wskazany zarządca sukcesyjny?", gap: "Brak zarządcy sukcesyjnego",
    tip: "W CEIDG (biznes.gov.pl) możesz za życia wskazać zarządcę sukcesyjnego. Dzięki temu firma może działać dalej, np. wypłacać pensje i realizować umowy. Bez tego zarządcę mogą powołać spadkobiercy u notariusza w ciągu 2 miesięcy, a do tego czasu wiele spraw stoi." },
  { id: "bank", q: "Czy ktoś poza Tobą ma pełnomocnictwo do konta firmowego?", gap: "Tylko Ty masz dostęp do konta firmowego",
    tip: "Pełnomocnik w banku pozwala zapłacić ZUS, podatki i dostawców, gdy Ty nie możesz. Pamiętaj, że pełnomocnictwa zwykle wygasają ze śmiercią mocodawcy – na tę sytuację jest zarządca sukcesyjny." },
  { id: "admin", q: "Czy jest drugi administrator poczty firmowej (np. Microsoft 365 / Google)?", gap: "Jeden administrator poczty",
    tip: "Gdy jedyny administrator nie jest dostępny, nikt nie odzyska dostępu do poczty i plików. Dodaj drugie konto administratora dla zaufanej osoby lub firmy, która dba o Twoje IT." },
  { id: "mfa", q: "Czy kody logowania (MFA) da się odzyskać bez Twojego telefonu, np. kody zapasowe w sejfie?", gap: "Logowanie zależy tylko od Twojego telefonu",
    tip: "Wygeneruj kody zapasowe do najważniejszych kont (bank, poczta, menedżer haseł) i schowaj je razem z teczką – w zamkniętej kopercie lub sejfie." },
  { id: "domena", q: "Czy domena jest zarejestrowana na firmę i z firmowym adresem kontaktowym?", gap: "Domena może być trudna do odzyskania",
    tip: "Sprawdź u rejestratora, na kogo jest domena i na jaki e-mail przychodzą przypomnienia o odnowieniu. Wygaśnięcie domeny wyłącza pocztę i stronę." },
  { id: "ksiegowa", q: "Czy księgowa lub zaufana osoba ma pełnomocnictwa do urzędu skarbowego, ZUS i uprawnienia w KSeF?", gap: "Brak pełnomocnictw do urzędów i KSeF",
    tip: "Pełnomocnictwa do e-Urzędu Skarbowego (np. UPL-1), ZUS (eZUS) i uprawnienia w KSeF pozwalają złożyć deklaracje i wystawić faktury, gdy Ty nie możesz." },
  { id: "kopie", q: "Czy wiadomo, gdzie są kopie zapasowe danych i jak je odtworzyć?", gap: "Nie wiadomo, gdzie są kopie danych",
    tip: "Wpisz w teczce, gdzie są kopie i kto umie je odtworzyć. Sprawdź swoje kopie w teście „Kopie zapasowe” na tej stronie." },
  { id: "wie", q: "Czy zaufana osoba wie, że teczka istnieje i gdzie ją znaleźć?", gap: "Nikt nie wie o teczce",
    tip: "Teczka pomaga tylko wtedy, gdy ktoś wie, gdzie jej szukać. Powiedz o niej jednej lub dwóm zaufanym osobom i aktualizuj ją co pół roku." },
];
let D = blank();
function blank() {
  return { firma: { nazwa: "", nip: "", forma: "jdg", wlasciciel: "", adres: "" }, osoby: [{ imie: "", rola: ROLES[0], tel: "", co: "" }],
    konta: ACC_START.map((u) => ({ u, login: "", gdzie: "", kto: "", odz: "" })), platnosci: PAY_START.map(([co, kiedy]) => ({ co, kwota: "", kiedy, skad: "" })),
    sprawy: "", dokumenty: "", inne: "", q: {} };
}
const field = (path, label, val, opts = {}) => {
  const id = "f_" + path.replace(/\W/g, "_");
  const inp = opts.area ? `<textarea id="${id}" data-p="${path}" rows="${opts.rows || 3}" placeholder="${esc(opts.ph || "")}">${esc(val)}</textarea>`
    : opts.sel ? `<select id="${id}" data-p="${path}">${opts.sel.map(([v, l]) => `<option value="${esc(v)}"${v === val ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`
    : `<input id="${id}" data-p="${path}" value="${esc(val)}" placeholder="${esc(opts.ph || "")}" autocomplete="off">`;
  return `<div><label for="${id}">${label}</label>${inp}</div>`;
};
function render() {
  const f = D.firma;
  $("tForm").innerHTML = `
  <section class="card"><h2>1. Firma</h2><div class="adv-grid">
    ${field("firma.nazwa", "Nazwa firmy", f.nazwa)}${field("firma.nip", "NIP", f.nip)}
    ${field("firma.forma", "Forma działalności", f.forma, { sel: [["jdg", "Jednoosobowa działalność"], ["sc", "Spółka cywilna"], ["spzoo", "Spółka z o.o. / inna spółka"], ["inna", "Inna"]] })}
    ${field("firma.wlasciciel", "Właściciel / osoba prowadząca", f.wlasciciel)}${field("firma.adres", "Adres firmy", f.adres)}
  </div></section>
  <section class="card"><h2>2. Ważne osoby</h2><p class="hint">Kto ma dostać teczkę, kto może działać w imieniu firmy i do kogo dzwonić.</p>
    ${D.osoby.map((o, i) => `<div class="rowbox"><div class="adv-grid">
      ${field(`osoby.${i}.imie`, "Imię i nazwisko", o.imie)}${field(`osoby.${i}.rola`, "Rola", o.rola, { sel: ROLES.map((r) => [r, r]) })}
      ${field(`osoby.${i}.tel`, "Telefon / e-mail", o.tel)}${field(`osoby.${i}.co`, "Co może zrobić / za co odpowiada", o.co)}</div>
      <button type="button" class="linkbtn del-row" data-del="osoby.${i}">usuń osobę</button></div>`).join("")}
    <button type="button" class="btn btn-ghost" data-add="osoby">+ Dodaj osobę</button></section>
  <section class="card"><h2>3. Konta i dostępy – bez haseł</h2><p class="hint">Dla każdego konta: gdzie jest dostęp (np. menedżer haseł, koperta w sejfie), kto jeszcze ma dostęp i jak go odzyskać. Puste wiersze nie trafią do wydruku.</p>
    ${D.konta.map((k, i) => `<div class="rowbox"><div class="adv-grid">
      ${field(`konta.${i}.u`, "Usługa", k.u)}${field(`konta.${i}.login`, "Login / adres konta (opcjonalnie)", k.login)}
      ${field(`konta.${i}.gdzie`, "Gdzie jest dostęp", k.gdzie, { ph: "np. menedżer haseł, koperta w sejfie" })}${field(`konta.${i}.kto`, "Kto jeszcze ma dostęp", k.kto)}
      ${field(`konta.${i}.odz`, "Jak odzyskać dostęp", k.odz, { ph: "np. infolinia banku, kody zapasowe w sejfie" })}</div>
      <button type="button" class="linkbtn del-row" data-del="konta.${i}">usuń</button></div>`).join("")}
    <button type="button" class="btn btn-ghost" data-add="konta">+ Dodaj konto</button></section>
  <section class="card"><h2>4. Stałe płatności i terminy</h2>
    ${D.platnosci.map((p, i) => `<div class="rowbox"><div class="adv-grid">
      ${field(`platnosci.${i}.co`, "Co", p.co)}${field(`platnosci.${i}.kwota`, "Kwota (ok.)", p.kwota)}
      ${field(`platnosci.${i}.kiedy`, "Termin", p.kiedy)}${field(`platnosci.${i}.skad`, "Z jakiego konta / jak", p.skad)}</div>
      <button type="button" class="linkbtn del-row" data-del="platnosci.${i}">usuń</button></div>`).join("")}
    <button type="button" class="btn btn-ghost" data-add="platnosci">+ Dodaj płatność</button></section>
  <section class="card"><h2>5. Bieżące sprawy i dokumenty</h2><div class="adv-grid">
    ${field("sprawy", "Najważniejsi klienci i pilne sprawy", D.sprawy, { area: true, ph: "kogo powiadomić, jakie zlecenia są w toku" })}
    ${field("dokumenty", "Gdzie są dokumenty i kopie zapasowe", D.dokumenty, { area: true, ph: "umowy, faktury, kopie danych, klucze" })}
    ${field("inne", "Inne wskazówki", D.inne, { area: true })}</div></section>
  <section class="card"><h2>6. Kilka pytań</h2><p class="hint">Na tej podstawie pokażemy, co warto uzupełnić.</p>
    ${QS.filter((q) => !q.jdg || D.firma.forma === "jdg").map((q) => `<fieldset class="secq"><legend>${q.q}</legend>
      ${["T", "N", "W"].map((v) => `<label><input type="radio" name="q_${q.id}" value="${v}"${D.q[q.id] === v ? " checked" : ""}> ${{ T: "Tak", N: "Nie", W: "Nie wiem" }[v]}</label>`).join("")}</fieldset>`).join("")}
  </section>`;
}
function setPath(path, val) {
  const parts = path.split("."); let o = D;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  o[parts[parts.length - 1]] = val;
}
function persist() { if ($("tRemember").checked) { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} } }
$("tForm").addEventListener("input", (e) => {
  const p = e.target.dataset.p;
  if (p) { setPath(p, e.target.value); if (p === "firma.forma") render(); }
  if (e.target.name && e.target.name.startsWith("q_")) D.q[e.target.name.slice(2)] = e.target.value;
  persist();
});
$("tForm").addEventListener("change", (e) => { if (e.target.name && e.target.name.startsWith("q_")) { D.q[e.target.name.slice(2)] = e.target.value; persist(); } });
$("tForm").addEventListener("click", (e) => {
  const a = e.target.dataset.add, d = e.target.dataset.del;
  if (a) { D[a].push(a === "osoby" ? { imie: "", rola: ROLES[0], tel: "", co: "" } : a === "konta" ? { u: "", login: "", gdzie: "", kto: "", odz: "" } : { co: "", kwota: "", kiedy: "", skad: "" }); render(); persist(); }
  if (d) { const [k, i] = d.split("."); D[k].splice(Number(i), 1); render(); persist(); }
});
function gaps() {
  const G = QS.filter((q) => (!q.jdg || D.firma.forma === "jdg") && D.q[q.id] !== "T");
  if (!D.osoby.some((o) => o.imie.trim())) G.unshift({ gap: "Nie wpisano żadnej zaufanej osoby", tip: "Wpisz przynajmniej jedną osobę, która dostanie teczkę i będzie wiedziała, co zrobić." });
  $("tGapList").innerHTML = G.length ? G.map((g) => `<li class="sev2"><b>${esc(g.gap)}</b>${esc(g.tip)}</li>`).join("") : `<li class="sev1"><b>Teczka wygląda na kompletną</b>Pamiętaj o aktualizacji co pół roku i po każdej zmianie banku, księgowej czy dostawcy poczty.</li>`;
  $("tGaps").classList.add("show");
  return G;
}
function doc() {
  const f = D.firma, today = new Date().toLocaleDateString("pl-PL");
  const row = (cells) => `<tr>${cells.map((c) => `<td>${esc(c || "")}</td>`).join("")}</tr>`;
  const konta = D.konta.filter((k) => k.login.trim() || k.gdzie.trim() || k.kto.trim() || k.odz.trim());
  const plat = D.platnosci.filter((p) => p.kwota.trim() || p.skad.trim() || p.kiedy.trim());
  const os = D.osoby.filter((o) => o.imie.trim());
  const G = QS.filter((q) => (!q.jdg || f.forma === "jdg") && D.q[q.id] !== "T");
  $("tDoc").innerHTML = `
  <h1>Teczka awaryjna firmy</h1>
  <p class="doc-meta">${esc(f.nazwa || "[nazwa firmy]")}${f.nip ? " · NIP " + esc(f.nip) : ""}${f.adres ? " · " + esc(f.adres) : ""}<br>Właściciel: ${esc(f.wlasciciel || "—")} · Stan na: ${esc(today)}</p>
  <p class="doc-warn">Dokument poufny. Przechowuj w bezpiecznym miejscu i przekaż tylko zaufanym osobom. Nie zawiera haseł.</p>
  <h2>Pierwsze kroki</h2>
  <ol><li>Skontaktuj się z osobami z listy poniżej – zacznij od księgowej i osoby zaufanej.</li>
  <li>Sprawdź stałe płatności z najbliższych dni (ZUS, podatki, wynajem), żeby nie narosły odsetki.</li>
  <li>Poinformuj najważniejszych klientów o sytuacji i ustaw automatyczną odpowiedź na poczcie firmowej.</li>
  ${f.forma === "jdg" ? "<li>Przy jednoosobowej działalności: jeśli właściciel zmarł, a nie ma zarządcy sukcesyjnego, spadkobiercy mogą go powołać u notariusza w ciągu 2 miesięcy.</li>" : ""}
  <li>Nie zamykaj kont ani usług, dopóki nie zostaną zabezpieczone dane i dokumenty.</li></ol>
  <h2>Ważne osoby</h2>${os.length ? `<table><thead><tr><th>Osoba</th><th>Rola</th><th>Kontakt</th><th>Zakres</th></tr></thead><tbody>${os.map((o) => row([o.imie, o.rola, o.tel, o.co])).join("")}</tbody></table>` : "<p>—</p>"}
  <h2>Konta i dostępy</h2>${konta.length ? `<table><thead><tr><th>Usługa</th><th>Login / konto</th><th>Gdzie jest dostęp</th><th>Kto jeszcze ma dostęp</th><th>Jak odzyskać</th></tr></thead><tbody>${konta.map((k) => row([k.u, k.login, k.gdzie, k.kto, k.odz])).join("")}</tbody></table>` : "<p>—</p>"}
  <h2>Stałe płatności</h2>${plat.length ? `<table><thead><tr><th>Co</th><th>Kwota</th><th>Termin</th><th>Jak płacone</th></tr></thead><tbody>${plat.map((p) => row([p.co, p.kwota, p.kiedy, p.skad])).join("")}</tbody></table>` : "<p>—</p>"}
  ${D.sprawy.trim() ? `<h2>Klienci i bieżące sprawy</h2><p class="pre">${esc(D.sprawy)}</p>` : ""}
  ${D.dokumenty.trim() ? `<h2>Dokumenty i kopie zapasowe</h2><p class="pre">${esc(D.dokumenty)}</p>` : ""}
  ${D.inne.trim() ? `<h2>Inne wskazówki</h2><p class="pre">${esc(D.inne)}</p>` : ""}
  ${G.length ? `<h2>Do uzupełnienia</h2><ul>${G.map((g) => `<li>${esc(g.gap)}</li>`).join("")}</ul>` : ""}
  <p class="doc-foot">Przygotowano w narzędziu „Teczka awaryjna firmy” – zyskwfirmie.pl. Aktualizuj co pół roku.</p>`;
}
const msg = (c, t) => { const m = $("tMsg"); m.className = `msg show ${c}`; m.textContent = t; };
$("tPrint").addEventListener("click", () => { gaps(); doc(); track("binder"); setTimeout(() => window.print(), 50); });
$("tExport").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ app: "zyskwfirmie-teczka", v: 1, data: D }, null, 1)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `teczka-awaryjna-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  msg("ok", "Zapisano plik na Twoim komputerze (folder Pobrane). Przechowuj go w bezpiecznym miejscu, np. na zaszyfrowanym pendrivie.");
});
$("tImport").addEventListener("change", (e) => {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try { const j = JSON.parse(r.result); if (j.app !== "zyskwfirmie-teczka") throw 0; D = Object.assign(blank(), j.data); render(); persist(); msg("ok", "Wczytano teczkę z pliku."); }
    catch { msg("warn", "To nie jest plik teczki z ZyskWFirmie."); }
  };
  r.readAsText(file); e.target.value = "";
});
$("tWipe").addEventListener("click", () => {
  if (!confirm("Usunąć wszystkie wpisane dane z tej strony i z pamięci przeglądarki?")) return;
  try { localStorage.removeItem(KEY); } catch {}
  D = blank(); $("tRemember").checked = false; render(); $("tGaps").classList.remove("show"); $("tDoc").innerHTML = ""; msg("ok", "Usunięto.");
});
$("tRemember").addEventListener("change", (e) => {
  if (e.target.checked) { persist(); msg("ok", "Teczka będzie zapamiętana w tej przeglądarce. Możesz to w każdej chwili cofnąć."); }
  else { try { localStorage.removeItem(KEY); } catch {} msg("ok", "Teczka nie jest już zapamiętana w przeglądarce."); }
});
try { const s = localStorage.getItem(KEY); if (s) { D = Object.assign(blank(), JSON.parse(s)); $("tRemember").checked = true; } } catch {}
render();
