"use strict";


const START_ROWS = [
  { name: "Microsoft 365", price: "", paid: "", used: "" },
  { name: "Program księgowy / do faktur", price: "", paid: "", used: "" },
  { name: "Telefony komórkowe (abonamenty)", price: "", paid: "", used: "" },
];

const rowsEl = document.getElementById("rows");

function addRow(r = { name: "", price: "", paid: "", used: "", term: "m", renew: "" }) {
  const tr = document.createElement("tr");
  tr.innerHTML =
    `<td data-label="Program lub usługa"><input class="f-name" list="names" placeholder="np. Microsoft 365" value="${esc(r.name)}"></td>` +
    `<td class="num" data-label="Cena za 1 licencję (zł/mies.)"><input class="f-price" inputmode="decimal" placeholder="0" value="${esc(r.price)}"></td>` +
    `<td class="num" data-label="Opłacane licencje"><input class="f-paid" inputmode="numeric" placeholder="0" value="${esc(r.paid)}"></td>` +
    `<td class="num" data-label="Faktycznie używane"><input class="f-used" inputmode="numeric" placeholder="0" value="${esc(r.used)}"></td>` +
    `<td class="contract" data-label="Umowa"><select class="f-term" aria-label="Rodzaj umowy">` +
      `<option value="m">miesięczna</option><option value="y">roczna</option><option value="24">na 24 miesiące</option></select>` +
      `<input class="f-renew" type="month" aria-label="Miesiąc odnowienia lub końca umowy" title="Miesiąc odnowienia lub końca umowy" value="${esc(r.renew || "")}" hidden></td>` +
    `<td class="actions"><button type="button" class="del" aria-label="Usuń pozycję">×</button></td>`;
  const term = tr.querySelector(".f-term"), renew = tr.querySelector(".f-renew");
  term.value = r.term || "m";
  const sync = () => { renew.hidden = term.value === "m"; };
  term.addEventListener("change", sync);
  sync();
  tr.querySelector(".del").addEventListener("click", () => tr.remove());
  rowsEl.appendChild(tr);
}

function readRows() {
  return [...rowsEl.querySelectorAll("tr")].map((tr) => ({
    name: tr.querySelector(".f-name").value.trim(),
    price: num(tr.querySelector(".f-price").value),
    paid: num(tr.querySelector(".f-paid").value),
    used: num(tr.querySelector(".f-used").value),
    term: tr.querySelector(".f-term").value,
    renew: tr.querySelector(".f-renew").value, // "RRRR-MM" albo ""
  })).filter((r) => r.name && r.price > 0 && r.paid > 0);
}

// Przykład „5 sekund”: typowa mała firma usługowa (8 osób). Daty odnowień liczone od dziś.
function monthFromNow(n) {
  const now = window.__TEST_NOW ? new Date(window.__TEST_NOW) : new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function demoRows() {
  return [
    { name: "Microsoft 365", price: "55", paid: "10", used: "7", term: "m" },
    { name: "Program księgowy / do faktur", price: "89", paid: "3", used: "1", term: "m" },
    { name: "Telefony komórkowe (abonamenty)", price: "45", paid: "9", used: "7", term: "24", renew: monthFromNow(4) },
    { name: "Zoom", price: "60", paid: "3", used: "2", term: "m" },
    { name: "Canva", price: "50", paid: "5", used: "2", term: "y", renew: monthFromNow(2) },
    { name: "Karty sportowe (Multisport, Medicover Sport)", price: "160", paid: "8", used: "6", term: "m" },
    { name: "Dysk w chmurze", price: "60", paid: "4", used: "4", term: "m" },
  ];
}
let demoMode = false;
function setRows(list) { rowsEl.innerHTML = ""; list.forEach(addRow); }
function setDemo(on) {
  demoMode = on;
  document.getElementById("demoNote").hidden = !on;
  document.getElementById("resultSub").textContent = on
    ? "Przykład: tak wygląda wynik dla typowej małej firmy."
    : "Szacunek na podstawie wpisanych danych.";
}

let lastRows = [];
function showResult() {
  const rows = readRows();
  lastRows = rows;
  const res = document.getElementById("result");
  const list = document.getElementById("findings");
  list.innerHTML = "";
  if (!rows.length) {
    document.getElementById("sumMonth").textContent = "Uzupełnij dane";
    document.getElementById("sumYear").textContent = "Wpisz przynajmniej jedną pozycję z ceną i liczbą licencji.";
    document.getElementById("sumNote").textContent = "";
    res.classList.add("show");
    return;
  }
  const a = analyse(rows, window.__TEST_NOW ? new Date(window.__TEST_NOW) : new Date());
  document.getElementById("sumMonth").textContent = `${zl(a.unusedMonth)} / mies.`;
  const allNow = a.delayed === 0 && a.unknownMonth === 0;
  document.getElementById("sumYear").textContent =
    (allNow
      ? `To ok. ${zl(a.unusedMonth * 12)} w ciągu najbliższych 12 miesięcy – wszystko możesz zmienić od razu.`
      : `W ciągu najbliższych 12 miesięcy realnie ok. ${zl(a.realYear)}, bo część umów zmniejszysz dopiero przy odnowieniu. Potem ${zl(a.unusedMonth * 12)} rocznie.`) +
    (a.checkMonth > 0 ? ` Do tego do ${zl(a.checkMonth)} miesięcznie w narzędziach, które mogą się dublować.` : "");
  document.getElementById("sumNote").textContent =
    (a.unknownMonth > 0 ? `${zl(a.unknownMonth)} miesięcznie dotyczy umów bez podanej daty odnowienia – nie liczymy tego w najbliższych 12 miesiącach. ` : "") +
    "Kalkulator pokazuje tylko nieużywane licencje i dublujące się narzędzia – tańsze pakiety czy zmiana dostawcy mogą dać więcej.";
  if (!a.findings.length) {
    list.innerHTML = `<li><b>Wygląda dobrze</b>Nie widzimy nieużywanych licencji ani dublujących się narzędzi wśród wpisanych pozycji.</li>`;
  } else {
    list.innerHTML = a.findings.map((f) => `<li class="${f.kind === "check" ? "check" : ""}"><b>${esc(f.title)}</b>${esc(f.text)}` +
      (f.tip ? `<span class="tip"><b>Jak to zrobić:</b> ${esc(f.tip)}</span>` : "") + `</li>`).join("") +
      `<li class="before"><b>Zanim cokolwiek wyłączysz</b>1) zrób kopię danych z kont, które usuwasz, 2) sprawdź, czy ktoś nie korzysta z konta wspólnie (np. skrzynka biura), 3) zapisz w kalendarzu daty odnowienia umów rocznych.</li>`;
  }
  fillPrintData(rows);
  res.classList.add("show");
  res.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Dane wejściowe w wersji do druku/PDF (pola formularza drukują się słabo).
function fillPrintData(rows) {
  const date = new Date().toLocaleDateString("pl-PL");
  document.getElementById("printData").innerHTML =
    `<h3>Wpisane abonamenty (${esc(date)}${demoMode ? ", dane przykładowe" : ""})</h3><ul>` +
    rows.map((r) => `<li>${esc(r.name)}: ${esc(String(r.price))} zł/licencja, opłacane ${esc(String(r.paid))}, używane ${esc(String(r.used))}, umowa ${esc(TERM_PL[r.term] || r.term)}${r.renew ? ", odnowienie " + esc(r.renew) : ""}</li>`).join("") +
    `</ul><p>Wygenerowano na zyskwfirmie.pl – wynik to szacunek na podstawie wpisanych danych.</p>`;
}

document.getElementById("addRow").addEventListener("click", () => addRow());
document.getElementById("calc").addEventListener("click", () => { setDemo(false); showResult(); if (lastRows.length) track("calc"); });
document.getElementById("demo")?.addEventListener("click", () => {
  setRows(demoRows());
  setDemo(true);
  showResult();
  track("example");
});
document.getElementById("clearDemo").addEventListener("click", () => {
  setRows(START_ROWS);
  setDemo(false);
  document.getElementById("result").classList.remove("show");
  document.getElementById("calcCard").scrollIntoView({ behavior: "smooth", block: "start" });
  rowsEl.querySelector(".f-price")?.focus({ preventScroll: true });
});
document.getElementById("savePdf").addEventListener("click", () => { track("pdf"); window.print(); });

// Zamówienie płatnego planu (49 zł): użytkownik sam wysyła swoje dane e-mailem (nic nie idzie automatycznie).
const TERM_PL = { m: "miesięczna", y: "roczna", "24": "24 mies." };
function planMailBody() {
  const lines = lastRows.map((r) => `- ${r.name}: ${r.price} zł/licencja, opłacane ${r.paid}, używane ${r.used}, umowa ${TERM_PL[r.term] || r.term}${r.renew ? ", odnowienie " + r.renew : ""}`);
  const data = JSON.stringify(lastRows.map((r) => ({ n: r.name, p: r.price, a: r.paid, u: r.used, t: r.term, r: r.renew || "" })));
  return "Dzień dobry,\nzamawiam pełny plan działania dla mojej firmy (49 zł). Proszę o potwierdzenie zamówienia i dane do przelewu.\n\nNazwa firmy (opcjonalnie): \n\nMoje abonamenty:\n" +
    lines.join("\n") + "\n\n---DANE---\n" + data + "\n---KONIEC---\n\nWysyłając tę wiadomość zgadzam się na wykorzystanie powyższych danych do przygotowania planu.";
}
const PLAN_SUBJECT = "Zamówienie: plan działania – ZyskWFirmie";
function planMsg(cls, text) { const m = document.getElementById("planMsg"); m.className = `msg show ${cls}`; m.textContent = text; }
document.getElementById("sendPlan").addEventListener("click", () => {
  if (!lastRows.length) return;
  const url = `mailto:kontakt@zyskwfirmie.pl?subject=${encodeURIComponent(PLAN_SUBJECT)}&body=${encodeURIComponent(planMailBody())}`;
  // Długie odnośniki mailto bywają obcinane przez programy pocztowe – wtedy lepiej skopiować treść.
  if (url.length > 1800) planMsg("warn", "Masz dużo pozycji – jeśli w otwartej wiadomości brakuje końcówki z danymi, użyj przycisku „Skopiuj treść maila” i wklej ją do nowej wiadomości.");
  track("send_plan");
  location.href = url;
});
document.getElementById("copyPlan").addEventListener("click", async () => {
  if (!lastRows.length) return;
  const text = planMailBody();
  try {
    await navigator.clipboard.writeText(text);
    track("copy_plan");
    planMsg("ok", "Skopiowano. Wklej (Ctrl+V) do nowej wiadomości na kontakt@zyskwfirmie.pl, temat: „" + PLAN_SUBJECT + "”.");
  } catch {
    planMsg("warn", "Nie udało się skopiować automatycznie. Zaznacz i skopiuj wynik ręcznie albo napisz na kontakt@zyskwfirmie.pl.");
  }
});
START_ROWS.forEach(addRow);

document.getElementById("signup").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("signupMsg");
  const email = document.getElementById("email").value.trim();
  const consent = document.getElementById("consent").checked;
  const industry = document.getElementById("industry").value;
  const show = (cls, text) => { msg.className = `msg show ${cls}`; msg.textContent = text; };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("warn", "Wpisz poprawny adres e-mail.");
  if (!consent) return show("warn", "Zaznacz zgodę na kontakt, żebyśmy mogli napisać, gdy narzędzie ruszy.");
  if (industry === "food") return show("warn", "Na razie nie obsługujemy firm z handlu spożywczego. Dziękujemy za zainteresowanie.");
  // Pułapka na boty: ludzie nie widzą tego pola, automaty je wypełniają.
  if (document.getElementById("website").value) return show("ok", "Dziękujemy! Napiszemy, gdy pełna wersja będzie gotowa.");
  if (!SUPABASE_URL || !SUPABASE_KEY) return show("warn", "To wersja testowa – zapisy jeszcze nie działają, nic nie zostało wysłane.");
  const btn = e.target.querySelector("button[type=submit]");
  if (btn.disabled) return;
  btn.disabled = true;
  setTimeout(() => { btn.disabled = false; }, 5000); // ochrona przed wielokrotnym klikaniem
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
      body: JSON.stringify({ p_email: email, p_size: document.getElementById("size").value, p_industry: industry, p_consent: true }),
    });
    if (!r.ok) throw new Error(String(r.status));
    show("ok", "Dziękujemy! Napiszemy, gdy pełna wersja będzie gotowa.");
    track("signup");
    e.target.reset();
  } catch (err) {
    show("warn", "Nie udało się zapisać. Spróbuj ponownie za chwilę.");
  }
});

// Ankieta „Co dodać dalej?” – anonimowe głosy w liczniku (bez treści, bez danych osobowych). Jeden głos na przeglądarkę.
(() => {
  const btn = document.getElementById("voteBtn"); if (!btn) return;
  const msg = document.getElementById("voteMsg");
  const show = (c, t) => { msg.className = `msg show ${c}`; msg.textContent = t; };
  let voted = false; try { voted = localStorage.getItem("zwf_voted") === "1"; } catch {}
  if (voted) { btn.disabled = true; show("ok", "Dziękujemy – Twój głos już jest policzony."); }
  btn.addEventListener("click", () => {
    const sel = [...document.querySelectorAll("#votes input:checked")].map((i) => i.value);
    if (!sel.length) return show("warn", "Zaznacz przynajmniej jedną rzecz.");
    sel.forEach((k) => track(k));
    try { localStorage.setItem("zwf_voted", "1"); } catch {}
    btn.disabled = true; show("ok", "Dziękujemy! Głos policzony anonimowo.");
  });
})();
