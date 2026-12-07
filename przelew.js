"use strict";
// Sprawdź przed przelewem. Biała lista: zapytanie z przeglądarki bezpośrednio do wl-api.mf.gov.pl (CORS dozwolony przez MF).
// Nic nie trafia na serwer ZyskWFirmie.
const $ = (id) => document.getElementById(id);
const digits = (s) => String(s || "").replace(/\D/g, "");
const MF = "https://wl-api.mf.gov.pl/api";
const BANKS = { "1020": "PKO Bank Polski", "1030": "Citi Handlowy", "1050": "ING Bank Śląski", "1090": "Santander Bank Polska", "1140": "mBank",
  "1160": "Bank Millennium", "1240": "Bank Pekao", "1320": "Bank Pocztowy", "1540": "BOŚ Bank", "1600": "BNP Paribas", "1610": "SGB-Bank",
  "1870": "Nest Bank", "1940": "Credit Agricole", "2030": "BNP Paribas", "2490": "Alior Bank" };
const FREE_MAIL = ["gmail.com", "wp.pl", "o2.pl", "onet.pl", "op.pl", "interia.pl", "interia.eu", "poczta.fm", "outlook.com", "hotmail.com", "live.com",
  "yahoo.com", "icloud.com", "gazeta.pl", "vp.pl", "tlen.pl", "proton.me", "protonmail.com", "poczta.onet.pl", "buziaczek.pl", "autograf.pl"];

function nipValid(n) {
  if (!/^\d{10}$/.test(n)) return false;
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const s = w.reduce((a, x, i) => a + x * Number(n[i]), 0) % 11;
  return s !== 10 && s === Number(n[9]);
}
function normAcc(raw) {
  const s = String(raw || "").replace(/\s|-/g, "").toUpperCase();
  if (/^[A-Z]{2}/.test(s) && !s.startsWith("PL")) return { foreign: true, country: s.slice(0, 2), nr: s };
  return { foreign: false, nr: digits(s) };
}
function ibanPLValid(nr) {
  if (!/^\d{26}$/.test(nr)) return false;
  const rearr = nr.slice(2) + "2521" + nr.slice(0, 2); // PL = 25 21
  let m = 0; for (const ch of rearr) m = (m * 10 + Number(ch)) % 97;
  return m === 1;
}
const bankId = (nr) => nr.slice(2, 6);
const bankName = (nr) => BANKS[bankId(nr)] || "";
const fmtAcc = (nr) => nr.replace(/^(\d{2})(\d{4})(\d{4})(\d{4})(\d{4})(\d{4})(\d{4})$/, "$1 $2 $3 $4 $5 $6 $7");
function domainOf(s) {
  s = String(s || "").trim().toLowerCase();
  if (s.includes("@")) s = s.split("@").pop();
  return s.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[\/>\s].*$/, "");
}
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const skeleton = (s) => s.replace(/rn/g, "m").replace(/vv/g, "w").replace(/[1il|]/g, "l").replace(/0/g, "o").replace(/5/g, "s").replace(/-/g, "");
const baseName = (d) => d.split(".")[0];
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
async function mf(path) {
  const r = await fetch(`${MF}/${path}?date=${today()}`, { headers: { Accept: "application/json" } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || `Błąd ${r.status}`);
  return j.result;
}

async function check(e) {
  e.preventDefault();
  const out = []; // {lvl: 3 bad | 2 warn | 1 ok, t, x}
  const add = (lvl, t, x) => out.push({ lvl, t, x });
  const nip = digits($("pNip").value);
  const acc = normAcc($("pAcc").value);
  const amount = num($("pAmount").value);
  const prev = normAcc($("pPrev").value);
  const fromD = domainOf($("pFrom").value), knownD = domainOf($("pKnown").value);
  let proof = "";
  $("pCheck").disabled = true; $("pCheck").textContent = "Sprawdzam…";
  try {
    // 1. Numer konta
    let accOk = false;
    if (!acc.nr) add(2, "Nie wpisano numeru konta", "Bez numeru konta nie sprawdzimy białej listy ani poprawności numeru.");
    else if (acc.foreign) add(2, `Konto zagraniczne (${acc.country})`, "Rachunków zagranicznych nie ma na polskiej białej liście. Przy polskim kontrahencie konto za granicą to sygnał do potwierdzenia telefonicznego.");
    else if (!ibanPLValid(acc.nr)) add(3, "Numer konta jest niepoprawny", "Suma kontrolna się nie zgadza – w numerze jest literówka albo został zmieniony. Nie wysyłaj przelewu, dopóki nie wyjaśnisz.");
    else { accOk = true; add(1, "Numer konta ma poprawną budowę", (bankName(acc.nr) ? `Bank według numeru: ${bankName(acc.nr)}. ` : "") + fmtAcc(acc.nr)); }
    // 2. NIP + biała lista
    if (!nip) add(2, "Nie wpisano NIP", "Bez NIP nie sprawdzimy firmy w wykazie podatników VAT.");
    else if (!nipValid(nip)) add(3, "NIP jest niepoprawny", "Suma kontrolna NIP się nie zgadza. Sprawdź fakturę – to może być błąd albo fałszywy dokument.");
    else {
      try {
        const s = await mf(`search/nip/${nip}`);
        const sub = s && s.subject;
        if (!sub) add(2, "Firmy nie ma w wykazie podatników VAT", "Nie jest zarejestrowana jako podatnik VAT (np. mała firma bez VAT) – jej kont nie sprawdzimy na białej liście. Potwierdź numer konta inną drogą.");
        else {
          const age = sub.registrationLegalDate ? (Date.now() - new Date(sub.registrationLegalDate)) / 864e5 : null;
          add(sub.statusVat === "Czynny" ? 1 : 2, `${sub.name}`, `Status VAT: ${sub.statusVat}.` + (sub.registrationLegalDate ? ` Rejestracja VAT: ${sub.registrationLegalDate}.` : "") + (sub.workingAddress || sub.residenceAddress ? ` Adres: ${sub.workingAddress || sub.residenceAddress}.` : ""));
          if (age !== null && age < 180) add(2, "Firma zarejestrowana niedawno", "Rejestracja w ostatnich 6 miesiącach. To nie musi nic znaczyć, ale przy dużej kwocie lub pierwszej płatności warto potwierdzić dane.");
          if (sub.removalDate) add(3, "Firma została wykreślona z rejestru VAT", `Data wykreślenia: ${sub.removalDate}. Nie płać bez wyjaśnienia.`);
          proof = `Wyszukanie w wykazie: ${s.requestDateTime}, identyfikator zapytania ${esc(s.requestId)}.`;
          if (accOk) {
            const c = await mf(`check/nip/${nip}/bank-account/${acc.nr}`);
            if (c.accountAssigned === "TAK") add(1, "Konto jest na białej liście tej firmy", "Numer konta jest przypisany do tego NIP w wykazie Ministerstwa Finansów.");
            else add(sub.statusVat === "Czynny" ? 3 : 2, "Konta NIE MA na białej liście tej firmy",
              (sub.hasVirtualAccounts ? "Firma używa rachunków wirtualnych – mogą być oznaczone w wykazie maską, więc potwierdź numer bezpośrednio u kontrahenta. " : "To częsty sygnał podmienionego numeru. Potwierdź numer telefonicznie, pod znanym Ci numerem. ") +
              (sub.statusVat === "Czynny" && amount > 15000 ? "Przy kwocie powyżej 15 000 zł brutto zapłata na konto spoza wykazu może mieć skutki podatkowe – możesz złożyć zawiadomienie ZAW-NR w ciągu 7 dni." : ""));
            proof = `Sprawdzenie konta w wykazie: ${c.requestDateTime}, identyfikator zapytania ${esc(c.requestId)} – zachowaj go jako potwierdzenie sprawdzenia.`;
          }
        }
      } catch (err) {
        add(2, "Nie udało się połączyć z białą listą", `Odpowiedź wykazu: ${err.message}. Spróbuj za chwilę albo sprawdź ręcznie na wykaz.podatki.gov.pl.`);
      }
    }
    // 3. Poprzedni numer konta
    if (prev.nr && acc.nr) {
      if (prev.nr === acc.nr) add(1, "Numer konta taki sam jak na poprzedniej fakturze", "");
      else add(3, "Numer konta jest INNY niż na poprzedniej fakturze",
        (!prev.foreign && !acc.foreign && bankId(prev.nr) !== bankId(acc.nr) ? "Nowe konto jest też w innym banku. " : "") +
        "Zmiana konta to najczęstszy element oszustwa. Zadzwoń do kontrahenta pod numer, który znasz z wcześniejszych dokumentów – nie z tej wiadomości.");
    }
    // 4. Domena nadawcy
    if (fromD) {
      if (FREE_MAIL.includes(fromD)) add(2, `Faktura przyszła z darmowej poczty (${fromD})`, "Firmy zwykle wysyłają faktury z adresu w swojej domenie. Nie musi to być oszustwo, ale warto upewnić się, że to ten kontrahent.");
      if (knownD && fromD !== knownD) {
        const close = lev(fromD, knownD) <= 2 || skeleton(fromD) === skeleton(knownD);
        const bf = baseName(fromD), bk = baseName(knownD);
        const sameBase = bf === bk || (bk.length >= 4 && bf.includes(bk)) || (bf.length >= 4 && bk.includes(bf));
        if (close || sameBase) add(3, "Adres nadawcy jest PODOBNY, ale inny niż zwykle", `Zwykle: ${knownD}, teraz: ${fromD}. Tak wyglądają podrobione domeny (np. zamienione litery, dopisany fragment, inna końcówka). Nie płać bez potwierdzenia telefonicznego.`);
        else add(2, "Faktura przyszła z innej domeny niż zwykle", `Zwykle: ${knownD}, teraz: ${fromD}. Upewnij się, że to na pewno ten kontrahent.`);
      } else if (knownD && fromD === knownD) add(1, "Adres nadawcy zgadza się z dotychczasowym", "Uwaga: przy przejętej skrzynce oszust pisze z prawdziwego adresu – dlatego zmiana konta zawsze wymaga telefonu.");
    }
    if ($("pChange").checked) add(3, "Prośba o zmianę konta lub pilną płatność", "To klasyczny scenariusz oszustwa „na zmianę rachunku”. Potwierdź telefonicznie, zanim cokolwiek zapłacisz.");
    if ($("pFirst").checked) add(2, "Pierwsza płatność do tej firmy", "Rozważ potwierdzenie danych u kontrahenta i niewielki przelew testowy.");
    if (amount > 15000 && !out.some((x) => x.t.startsWith("Konto jest na białej"))) add(2, "Kwota powyżej 15 000 zł", "Przy takich kwotach sprawdzenie białej listy jest szczególnie ważne (skutki podatkowe). Zachowaj identyfikator zapytania.");
  } finally {
    $("pCheck").disabled = false; $("pCheck").textContent = "Sprawdź";
  }
  const worst = Math.max(...out.map((x) => x.lvl));
  const v = $("pVerdict");
  v.className = "verdict v" + worst;
  v.textContent = worst === 3 ? "Wstrzymaj przelew i potwierdź dane telefonicznie." : worst === 2 ? "Są sprawy do wyjaśnienia – sprawdź je przed przelewem." : "Nie wykryliśmy sygnałów ostrzegawczych.";
  $("pList").innerHTML = out.sort((a, b) => b.lvl - a.lvl).map((x) => `<li class="sev${x.lvl}"><b>${esc(x.t)}</b>${esc(x.x)}</li>`).join("");
  $("pProof").innerHTML = proof || "Bez sprawdzenia w wykazie nie ma identyfikatora zapytania.";
  $("pResult").classList.add("show");
  $("pResult").scrollIntoView({ behavior: "smooth", block: "start" });
  track("transfer");
}
$("pForm").addEventListener("submit", check);
$("pPrint").addEventListener("click", () => window.print());
