"use strict";
// Przełączanie list, zapamiętywanie zaznaczeń w localStorage, druk.
const LISTS = ["odejscie", "nowy", "umowa", "kopie"];
const KEY = "zwf_checklist_v1";
let state = {};
try { state = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { state = {}; }
let current = "odejscie";
function show(id, push = true) {
  if (!LISTS.includes(id)) id = "odejscie";
  current = id;
  LISTS.forEach((l) => document.getElementById(l).classList.toggle("hidden", l !== id));
  document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.list === id)));
  if (push) history.replaceState(null, "", "#" + id);
}
document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => show(b.dataset.list)));
LISTS.forEach((l) => {
  document.querySelectorAll(`#${l} input[type=checkbox]`).forEach((cb, i) => {
    const k = `${l}:${i}`;
    cb.checked = !!state[k];
    cb.addEventListener("change", () => { state[k] = cb.checked; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} });
  });
});
document.getElementById("printList").addEventListener("click", () => { track("checklist"); window.print(); });
document.getElementById("resetList").addEventListener("click", () => {
  document.querySelectorAll(`#${current} input[type=checkbox]`).forEach((cb, i) => { cb.checked = false; delete state[`${current}:${i}`]; });
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
});
show(location.hash.slice(1), false);
