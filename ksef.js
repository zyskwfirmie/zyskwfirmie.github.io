"use strict";
// Checklista KSeF – zaznaczenia w localStorage, postęp, druk, przypomnienie w Kalendarzu Google.
const KEY = "zwf_ksef_v1";
const boxes = [...document.querySelectorAll("#ksefList input[type=checkbox]")];
let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
function progress() {
  const n = boxes.filter((b) => b.checked).length;
  document.getElementById("kProgress").textContent = n === boxes.length ? `Gotowe: ${n} z ${boxes.length}. Dobra robota.` : `Zrobione: ${n} z ${boxes.length}.`;
}
boxes.forEach((b, i) => { b.checked = !!st[i]; b.addEventListener("change", () => { st[i] = b.checked; save(); progress(); }); });
progress();
document.getElementById("kPrint").addEventListener("click", () => { track("checklist"); window.print(); });
document.getElementById("kReset").addEventListener("click", () => { boxes.forEach((b) => { b.checked = false; }); st = {}; save(); progress(); });
const p = new URLSearchParams({ action: "TEMPLATE", text: "KSeF – sprawdzić gotowość firmy", dates: "20261215/20261216",
  details: "Checklista: zyskwfirmie.pl/ksef.html\nOd 1.01.2027 faktury dla firm wystawiamy w KSeF." });
document.getElementById("kCal").href = "https://calendar.google.com/calendar/render?" + p.toString();
