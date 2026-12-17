"use strict";
// Ekran startowy aplikacji: najbliższe terminy (z terminy.html, tylko z pamięci tego urządzenia) i instalacja.
const $ = (id) => document.getElementById(id);
const MIES = { M: 1, Q: 3, H: 6, Y: 12 };
const dzis = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
// Najbliższe wystąpienie terminu: cykliczne przesuwamy do przodu, zawsze licząc od daty wpisanej (31. → ostatni dzień krótszego miesiąca).
function najblizszy(e) {
  const [y, m, d] = e.date.split("-").map(Number), krok = MIES[e.rep], t = dzis();
  const w = (k) => new Date(y, m - 1 + k, Math.min(d, new Date(y, m + k, 0).getDate()));
  if (!krok) return w(0);
  let k = 0; while (w(k) < t) k += krok;
  return w(k);
}
const zaIle = (d) => Math.round((d - dzis()) / 864e5);
const opis = (n) => n === 0 ? "dziś" : n === 1 ? "jutro" : n === -1 ? "wczoraj" : n < 0 ? `${-n} dni temu` : `za ${n} dni`;
function terminy() {
  let E = []; try { E = JSON.parse(localStorage.getItem("zwf_terminy_v1")) || []; } catch {}
  const L = E.filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e && e.date)).map((e) => { const d = najblizszy(e); return { t: e.title, d, n: zaIle(d), b: e.before }; })
    .filter((x) => x.n >= -14).sort((a, b) => a.d - b.d);
  const ul = $("aList"); ul.textContent = "";
  for (const x of L.slice(0, 4)) {
    const li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("span");
    b.textContent = x.t; s.textContent = `${x.d.toLocaleDateString("pl-PL", { day: "numeric", month: "long" })} · ${opis(x.n)}`;
    if (x.n <= x.b) li.className = x.n < 0 ? "po" : "blisko";
    li.append(b, s); ul.append(li);
  }
  $("aEmpty").hidden = L.length > 0;
  $("aMore").textContent = L.length > 4 ? `Wszystkie terminy (${L.length}) →` : L.length ? "Dodaj lub zmień termin →" : "Dodaj pierwszy termin →";
}
terminy();
document.addEventListener("visibilitychange", () => { if (!document.hidden) terminy(); });
addEventListener("pageshow", terminy);

if (new URLSearchParams(location.search).has("brak")) $("aBrak").hidden = false;

// Instalacja: Chrome/Edge/Samsung pokazują własne okno, iPhone wymaga kroków ręcznych.
let okno = null;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const jak = $(ios ? "jakIos" : /Android/.test(navigator.userAgent) ? "jakAndroid" : "jakPc");
jak.open = true;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); okno = e; });
$("aInstall").addEventListener("click", async () => { 
  if (!okno) { // przeglądarka nie daje własnego okna (iPhone, część Androidów) – pokazujemy kroki dla tego urządzenia
    jak.open = true; jak.classList.add("pokaz"); jak.scrollIntoView({ behavior: "smooth", block: "center" }); return;
  }
  const o = okno; okno = null; await o.prompt();
});
addEventListener("appinstalled", () => { track("app_install"); $("aInstall").hidden = true; $("aDone").hidden = false; });
