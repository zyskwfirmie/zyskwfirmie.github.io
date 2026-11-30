"use strict";
// Zapisy trafiają do Supabase (funkcja public.signup, patrz supabase/schema.sql).
// Pusty SUPABASE_URL = wersja testowa, nic nie jest wysyłane.
// Klucz "publishable" jest publiczny z założenia (baza chroniona przez RLS) – NIE wklejaj tu klucza "secret"/service_role.
const SUPABASE_URL = "https://kwllgomituekhxgregkp.supabase.co";
const SUPABASE_KEY = "sb_publishable_AI8VcsoADUqcv8OKP9UMqw_dTAIcZrp";

// Anonimowy licznik (bez cookies, bez identyfikatorów) – patrz supabase/licznik.sql. Błędy ignorujemy.
function track(kind) {
  if (!SUPABASE_URL || !SUPABASE_KEY || location.hostname !== "zyskwfirmie.pl") return; // localhost/testy nie liczą się
  try {
    fetch(`${SUPABASE_URL}/rest/v1/rpc/track`, {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
      body: JSON.stringify({ p_kind: kind }),
    }).catch(() => {});
  } catch {}
}
track("visit");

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
  res.classList.add("show");
  res.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("addRow").addEventListener("click", () => addRow());
document.getElementById("calc").addEventListener("click", () => { showResult(); if (lastRows.length) track("calc"); });

// Darmowy plan dla testerów: użytkownik sam wysyła swoje dane e-mailem (nic nie idzie automatycznie).
const TERM_PL = { m: "miesięczna", y: "roczna", "24": "24 mies." };
function planMailBody() {
  const lines = lastRows.map((r) => `- ${r.name}: ${r.price} zł/licencja, opłacane ${r.paid}, używane ${r.used}, umowa ${TERM_PL[r.term] || r.term}${r.renew ? ", odnowienie " + r.renew : ""}`);
  const data = JSON.stringify(lastRows.map((r) => ({ n: r.name, p: r.price, a: r.paid, u: r.used, t: r.term, r: r.renew || "" })));
  return "Dzień dobry,\nproszę o darmowy pełny plan działania dla mojej firmy.\n\nNazwa firmy (opcjonalnie): \n\nMoje abonamenty:\n" +
    lines.join("\n") + "\n\n---DANE---\n" + data + "\n---KONIEC---\n\nWysyłając tę wiadomość zgadzam się na wykorzystanie powyższych danych do przygotowania planu.";
}
const PLAN_SUBJECT = "Darmowy plan – ZyskWFirmie";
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
