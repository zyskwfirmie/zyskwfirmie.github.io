"use strict";
// Strefa Agro: zakładki i checklista w localStorage.
(() => {
  const $ = (id) => document.getElementById(id), KEY = "zwf_agro_v1";
  function show(t) {
    document.querySelectorAll(".rtab").forEach((s) => s.classList.toggle("hidden", s.id !== t));
    document.querySelectorAll("#rTabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === t)));
    history.replaceState(null, "", "#" + t);
  }
  $("rTabs").addEventListener("click", (e) => { if (e.target.dataset.t) show(e.target.dataset.t); });
  const fromHash = () => { const h = location.hash.slice(1); if (h && document.querySelector(`#rTabs [data-t="${CSS.escape(h)}"]`)) show(h); };
  fromHash(); addEventListener("hashchange", fromHash);
  const boxes = [...document.querySelectorAll("#checklista input")];
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const prog = () => { $("prog").textContent = `Zrobione: ${boxes.filter((b) => b.checked).length} z ${boxes.length}`; };
  boxes.forEach((b, i) => { b.checked = !!st[i]; b.addEventListener("change", () => { st[i] = b.checked; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} prog(); }); });
  prog(); $("print").addEventListener("click", () => print());
})();
