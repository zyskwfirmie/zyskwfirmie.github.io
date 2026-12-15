"use strict";
// Strefa rolnika: zakładki, eksport kalendarza .ics, checklista w localStorage.
const $ = (id) => document.getElementById(id);
function show(t) {
  document.querySelectorAll(".rtab").forEach((s) => s.classList.toggle("hidden", s.id !== t));
  document.querySelectorAll("#rTabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === t)));
  history.replaceState(null, "", "#" + t);
}
$("rTabs").addEventListener("click", (e) => { if (e.target.dataset.t) show(e.target.dataset.t); });
const fromHash = () => { const h = location.hash.slice(1); if (document.querySelector(`#rTabs [data-t="${CSS.escape(h)}"]`)) show(h); };
fromHash(); addEventListener("hashchange", fromHash);

// --- kalendarz .ics ---
const compact = (s) => s.replace(/-/g, "");
const addDays = (s, n) => { const [y, m, d] = s.split("-").map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}`; };
const icsText = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function fold(line) { const enc = new TextEncoder(); const out = []; let cur = "", n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; } cur += ch; n += b; } out.push(cur); return out.join("\r\n "); }
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now()) + "@zyskwfirmie.pl";
function ics(items) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ZyskWFirmie//Kalendarz rolnika//PL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Kalendarz rolnika"];
  const ev = (sum, date, desc, alarm) => {
    L.push("BEGIN:VEVENT", "UID:" + uid(), "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + compact(date), "DTEND;VALUE=DATE:" + addDays(date, 1), "SUMMARY:" + icsText(sum), "DESCRIPTION:" + icsText(desc), "TRANSP:TRANSPARENT");
    if (alarm) L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(sum), `TRIGGER:-P${alarm}DT0H`, "END:VALARM");
    L.push("END:VEVENT");
  };
  for (const c of items) for (const d of c.d) {
    const desc = c.n + "\nzyskwfirmie.pl/rolnicy.html";
    ev(c.t, d, desc, c.b);
    const r = addDays(d, -c.b); ev(`Przypomnienie: ${c.t} (za ${c.b} dni)`, `${r.slice(0, 4)}-${r.slice(4, 6)}-${r.slice(6)}`, desc, 0);
  }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}
$("rIcs").addEventListener("click", () => {
  const sel = [...document.querySelectorAll("[data-cal]:checked")].map((b) => b.dataset.cal);
  const items = CAL.filter((c) => sel.includes(c.k));
  const m = $("rMsg");
  if (!items.length) { m.className = "msg show warn"; m.textContent = "Zaznacz przynajmniej jeden termin."; return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics(items)], { type: "text/calendar;charset=utf-8" }));
  a.download = "kalendarz-rolnika-2027.ics"; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  track("farm");
  m.className = "msg show ok"; m.textContent = "Pobrano plik kalendarz-rolnika-2027.ics – otwórz go albo zaimportuj do kalendarza.";
});

// --- checklista ---
const KEY = "zwf_rolnik_v1";
const boxes = [...document.querySelectorAll("#checklista input[type=checkbox]")];
let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
const prog = () => { $("rProgress").textContent = `Zrobione: ${boxes.filter((b) => b.checked).length} z ${boxes.length}.`; };
boxes.forEach((b, i) => { b.checked = !!st[i]; b.addEventListener("change", () => { st[i] = b.checked; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} prog(); }); });
prog();
$("rPrint").addEventListener("click", () => window.print());
