"use strict";
// Terminy firmy – lista w przeglądarce + eksport .ics (przypomnienia wysyła kalendarz użytkownika). Nic nie jest wysyłane.
const KEY = "zwf_terminy_v1";
const $ = (id) => document.getElementById(id);
const SUGGEST = ["Odnowienie domeny", "Odnowienie hostingu strony", "Odnowienie Microsoft 365 / Google Workspace", "Koniec umowy z operatorem (telefony, internet)",
  "Ubezpieczenie OC firmy", "OC/AC samochodu firmowego", "Przegląd techniczny samochodu", "Koniec umowy leasingu", "Badania okresowe pracownika", "Szkolenie BHP",
  "Składki ZUS", "VAT i JPK", "Zaliczka na podatek dochodowy", "Test odtworzenia kopii zapasowych", "Przegląd licencji i abonamentów",
  "Aktualizacja teczki awaryjnej", "Wygaśnięcie certyfikatu SSL strony", "Odnowienie antywirusa", "Przegląd gaśnic"];
$("eSuggest").innerHTML = SUGGEST.map((s) => `<option value="${esc(s)}">`).join("");
const REP = { "": "jednorazowo", M: "co miesiąc", Q: "co kwartał", H: "co pół roku", Y: "co rok" };
const RRULE = { M: "FREQ=MONTHLY", Q: "FREQ=MONTHLY;INTERVAL=3", H: "FREQ=MONTHLY;INTERVAL=6", Y: "FREQ=YEARLY" };
let E = [];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const pl = (s) => { const [y, m, d] = s.split("-"); return `${d}.${m}.${y}`; };
const addDays = (s, n) => { const [y, m, d] = s.split("-").map(Number); return iso(new Date(y, m - 1, d + n)); };
const compact = (s) => s.replace(/-/g, "");
function nextDay(day) { const t = new Date(); let d = new Date(t.getFullYear(), t.getMonth(), day); if (d <= t) d = new Date(t.getFullYear(), t.getMonth() + 1, day); return iso(d); }
function inMonths(n) { const t = new Date(); return iso(new Date(t.getFullYear(), t.getMonth() + n, 1)); }

function persist() { if ($("eRemember").checked) { try { localStorage.setItem(KEY, JSON.stringify(E)); } catch {} } }
function render() {
  E.sort((a, b) => a.date.localeCompare(b.date));
  $("eEmpty").hidden = E.length > 0;
  $("eList").innerHTML = E.length ? `<thead><tr><th>Termin</th><th>Co</th><th>Powtarzanie</th><th>Przypomnienie</th><th></th></tr></thead><tbody>` +
    E.map((e, i) => `<tr><td data-label="Termin"><b>${pl(e.date)}</b></td><td data-label="Co">${esc(e.title)}${e.note ? `<small class="sub-note">${esc(e.note)}</small>` : ""}</td>` +
      `<td data-label="Powtarzanie">${REP[e.rep]}</td><td data-label="Przypomnienie">${e.before} dni wcześniej</td>` +
      `<td class="no-print"><a class="linkbtn" href="${gcal(e)}" target="_blank" rel="noopener">Google</a> · <button type="button" class="linkbtn" data-del="${i}">usuń</button></td></tr>`).join("") + "</tbody>" : "";
}
function gcal(e) {
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${compact(e.date)}/${compact(addDays(e.date, 1))}`,
    details: (e.note ? e.note + "\n\n" : "") + `Przypomnij ${e.before} dni wcześniej. Dodane z zyskwfirmie.pl/terminy.html` });
  if (e.rep) p.set("recur", "RRULE:" + RRULE[e.rep]);
  return "https://calendar.google.com/calendar/render?" + p.toString();
}
function add(title, date, rep, before, note) { E.push({ title, date, rep, before: Number(before), note: note || "" }); render(); persist(); }
$("eAdd").addEventListener("click", () => {
  const t = $("eTitle").value.trim(), d = $("eDate").value;
  if (!t) return $("eTitle").focus();
  if (!d) return $("eDate").focus();
  add(t, d, $("eRepeat").value, $("eBefore").value, $("eNote").value.trim());
  $("eTitle").value = ""; $("eNote").value = ""; $("eTitle").focus();
});
$("eStd").addEventListener("click", () => {
  add("Składki ZUS", nextDay(20), "M", 3, "Termin płatności składek – 20. dzień miesiąca.");
  add("Test odtworzenia kopii zapasowych", inMonths(1), "Q", 7, "Checklista: zyskwfirmie.pl/checklisty.html#kopie");
  add("Przegląd licencji i abonamentów", inMonths(1), "Q", 7, "Kalkulator: zyskwfirmie.pl");
  add("Aktualizacja teczki awaryjnej", inMonths(6), "H", 14, "zyskwfirmie.pl/teczka.html");
  msg("ok", "Dodano typowe terminy – popraw daty i usuń te, które Cię nie dotyczą. VAT, zaliczki na podatek i inne dodaj według swojej sytuacji.");
});
$("eList").addEventListener("click", (ev) => { const i = ev.target.dataset.del; if (i !== undefined) { E.splice(Number(i), 1); render(); persist(); } });

// --- iCalendar ---
const icsText = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function fold(line) {
  const enc = new TextEncoder(); const out = []; let cur = "", n = 0;
  for (const ch of line) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; } cur += ch; n += b; }
  out.push(cur); return out.join("\r\n ");
}
function uid() { return (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now()) + "@zyskwfirmie.pl"; }
function ics() {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ZyskWFirmie//Terminy firmy//PL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Terminy firmy"];
  const ev = (summary, date, rep, desc, alarmDays) => {
    L.push("BEGIN:VEVENT", "UID:" + uid(), "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + compact(date), "DTEND;VALUE=DATE:" + compact(addDays(date, 1)),
      "SUMMARY:" + icsText(summary), "DESCRIPTION:" + icsText(desc), "TRANSP:TRANSPARENT");
    if (rep) L.push("RRULE:" + RRULE[rep]);
    if (alarmDays !== null) L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(summary), `TRIGGER:-P${alarmDays}DT0H`, "END:VALARM");
    L.push("END:VEVENT");
  };
  for (const e of E) {
    const desc = (e.note ? e.note + "\n" : "") + "Dodane z zyskwfirmie.pl/terminy.html";
    ev(e.title, e.date, e.rep, desc, e.before);
    ev(`Przypomnienie: ${e.title} (za ${e.before} dni)`, addDays(e.date, -e.before), e.rep, `Termin: ${pl(e.date)}. ` + desc, null);
  }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}
const msg = (c, t) => { const m = $("eMsg"); m.className = `msg show ${c}`; m.textContent = t; };
$("eIcs").addEventListener("click", () => {
  if (!E.length) return msg("warn", "Najpierw dodaj przynajmniej jeden termin.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics()], { type: "text/calendar;charset=utf-8" }));
  a.download = "terminy-firmy.ics"; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  track("calendar");
  msg("ok", "Pobrano plik terminy-firmy.ics. Zaimportuj go do kalendarza – instrukcja poniżej.");
});
$("ePrint").addEventListener("click", () => window.print());
$("eWipe").addEventListener("click", () => {
  if (!confirm("Usunąć wszystkie terminy z tej strony i z pamięci przeglądarki?")) return;
  E = []; try { localStorage.removeItem(KEY); } catch {} $("eRemember").checked = IN_APP; render(); msg("ok", "Usunięto.");
});
$("eRemember").addEventListener("change", (e) => {
  try { localStorage.setItem(KEY + "_nie", e.target.checked ? "" : "1"); } catch {}
  if (e.target.checked) { persist(); msg("ok", "Lista będzie zapamiętana w tej przeglądarce."); }
  else { try { localStorage.removeItem(KEY); } catch {} msg("ok", "Lista nie jest już zapamiętana."); }
});
try { const s = localStorage.getItem(KEY); if (s) { E = JSON.parse(s); $("eRemember").checked = true; }
  else if (IN_APP && !localStorage.getItem(KEY + "_nie")) $("eRemember").checked = true; // w aplikacji lista ma przetrwać zamknięcie
} catch {}
render();
