"use strict";
// Zapisy trafiają do Supabase (funkcja public.signup, patrz supabase/schema.sql).
// Pusty SUPABASE_URL = wersja testowa, nic nie jest wysyłane.
// Klucz "publishable" jest publiczny z założenia (baza chroniona przez RLS) – NIE wklejaj tu klucza "secret"/service_role.
const SUPABASE_URL = "https://kwllgomituekhxgregkp.supabase.co";
const SUPABASE_KEY = "sb_publishable_AI8VcsoADUqcv8OKP9UMqw_dTAIcZrp";

const START_ROWS = [
  { name: "Microsoft 365", price: "", paid: "", used: "" },
  { name: "Program księgowy / do faktur", price: "", paid: "", used: "" },
  { name: "Telefony komórkowe (abonamenty)", price: "", paid: "", used: "" },
];

// Narzędzia, które często robią to samo (duplikaty do sprawdzenia).
const OVERLAPS = [
  { tools: ["zoom"], with: ["microsoft 365", "google workspace"], text: "Zoom może dublować wideorozmowy z pakietu (Teams w Microsoft 365, Meet w Google Workspace)." },
  { tools: ["slack"], with: ["microsoft 365", "google workspace"], text: "Slack może dublować czat z pakietu (Teams w Microsoft 365, Chat w Google Workspace)." },
  { tools: ["google workspace"], with: ["microsoft 365"], text: "Płacisz za dwa pakiety biurowe naraz (Microsoft 365 i Google Workspace)." },
  { tools: ["dysk w chmurze"], with: ["microsoft 365", "google workspace"], text: "Osobny dysk w chmurze może dublować miejsce z pakietu (OneDrive w Microsoft 365, Dysk Google w Workspace)." },
];

const rowsEl = document.getElementById("rows");

function num(v) {
  const n = parseFloat(String(v).replace(",", ".").replace(/\s/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
function zl(n) {
  return Math.round(n).toLocaleString("pl-PL") + " zł";
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const MONTHS_GEN = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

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

// Za ile miesięcy można realnie zmniejszyć umowę: 0 = od razu, null = nie wiadomo (brak daty).
function monthsUntilChange(r, now) {
  if (r.term === "m") return 0;
  const m = /^(\d{4})-(\d{2})$/.exec(r.renew || "");
  if (!m) return null;
  const nowIdx = now.getFullYear() * 12 + now.getMonth();
  let idx = Number(m[1]) * 12 + Number(m[2]) - 1;
  if (r.term === "y") { while (idx < nowIdx) idx += 12; } // roczna odnawia się co rok
  return Math.max(0, idx - nowIdx);                      // 24 mies.: po końcu umowy – od razu
}
function fromWhen(months, now) {
  if (months === 0) return "od razu";
  const d = new Date(now.getFullYear(), now.getMonth() + months, 1);
  return `od ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

function analyse(rows, now = new Date()) {
  const findings = [];
  let unusedMonth = 0, realYear = 0, unknownMonth = 0, delayed = 0;
  for (const r of rows) {
    const used = Math.min(r.used, r.paid);
    const unused = r.paid - used;
    if (unused <= 0) continue;
    const cost = unused * r.price;
    unusedMonth += cost;
    const wait = monthsUntilChange(r, now);
    let when;
    if (wait === null) {
      unknownMonth += cost;
      when = "Umowa długoterminowa bez podanej daty – zmienisz to zwykle dopiero przy odnowieniu lub końcu umowy.";
    } else {
      realYear += cost * Math.max(0, 12 - wait);
      if (wait > 0) delayed++;
      when = wait === 0 ? "Możesz to zmienić od razu." : `Przy tej umowie zaoszczędzisz ${fromWhen(wait, now)}, przy odnowieniu lub końcu umowy.`;
    }
    findings.push({
      kind: "save",
      title: used === 0 ? `${r.name}: nikt nie korzysta` : `${r.name}: ${unused} nieużywan${unused === 1 ? "a licencja" : (unused < 5 ? "e licencje" : "ych licencji")}`,
      text: (used === 0
        ? `Do rozważenia wypowiedzenie – ${zl(cost)} miesięcznie. `
        : `Zmniejszenie liczby licencji do ${used} to ${zl(cost)} miesięcznie. `) + when,
    });
  }
  const lower = rows.map((r) => ({ key: r.name.toLowerCase(), r }));
  const has = (k) => lower.some((x) => x.key.includes(k));
  let checkMonth = 0;
  for (const o of OVERLAPS) {
    const tool = lower.find((x) => o.tools.some((t) => x.key.includes(t)));
    if (tool && o.with.some(has)) {
      const used = Math.min(tool.r.used, tool.r.paid);
      const cost = used * tool.r.price; // to, co zostaje po usunięciu nieużywanych
      if (cost <= 0) continue; // całe narzędzie już policzone jako nieużywane
      checkMonth += cost;
      const wait = monthsUntilChange(tool.r, now);
      const when = wait === 0 ? "" : (wait === null ? " Przy umowie długoterminowej – dopiero przy odnowieniu." : ` Przy tej umowie – ${fromWhen(wait, now)}.`);
      findings.push({ kind: "check", title: "Do sprawdzenia: narzędzia się dublują", text: `${o.text} Jeśli zrezygnujesz, odzyskasz do ${zl(cost)} miesięcznie.${when}` });
    }
  }
  return { unusedMonth, realYear, unknownMonth, delayed, checkMonth, findings };
}

function showResult() {
  const rows = readRows();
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
    list.innerHTML = a.findings.map((f) => `<li class="${f.kind === "check" ? "check" : ""}"><b>${esc(f.title)}</b>${esc(f.text)}</li>`).join("");
  }
  res.classList.add("show");
  res.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("addRow").addEventListener("click", () => addRow());
document.getElementById("calc").addEventListener("click", showResult);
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
    e.target.reset();
  } catch (err) {
    show("warn", "Nie udało się zapisać. Spróbuj ponownie za chwilę.");
  }
});
