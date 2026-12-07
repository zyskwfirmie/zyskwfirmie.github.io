"use strict";
// Filtr oszustw po kanale + druk ściągi (tylko zasady i „co zrobić”).
const tabs = document.getElementById("sTabs");
tabs.addEventListener("click", (e) => {
  const f = e.target.dataset.f; if (!f) return;
  tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b === e.target)));
  document.querySelectorAll("#sList .scam").forEach((c) => { c.hidden = f !== "all" && c.dataset.ch !== f; });
});
document.getElementById("sPrint").addEventListener("click", () => {
  document.body.classList.add("print-cheat");
  window.print();
  setTimeout(() => document.body.classList.remove("print-cheat"), 500);
});
