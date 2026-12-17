"use strict";
// Wspólne dla wszystkich stron: połączenie z Supabase (zapisy, licznik).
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

// Menu na telefonie
(() => {
  const b = document.getElementById("navToggle"), n = document.getElementById("mainnav");
  if (!b || !n) return;
  b.addEventListener("click", () => { const o = n.classList.toggle("open"); b.setAttribute("aria-expanded", String(o)); });
  n.addEventListener("click", (e) => { if (e.target.tagName === "A") { n.classList.remove("open"); b.setAttribute("aria-expanded", "false"); } });
})();

// Zainstalowana aplikacja (aplikacja.html): dolne menu, logo prowadzi do ekranu startowego, działanie bez internetu.
// W zwykłej przeglądarce nic z tego nie działa.
const IN_APP = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
if (IN_APP) (() => {
  const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const T = [["aplikacja.html", "Start", '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'],
    ["terminy.html", "Terminy", '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    ["przelew.html", "Przelew", '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M8 15l2 2 4-4"/>'],
    ["teczka.html", "Teczka", '<path d="M3 7h18v13H3zM8 7V4h8v3M3 12h18"/>'],
    ["zgloszenie.html", "Pomoc", '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/>']];
  const n = document.createElement("nav"), tu = location.pathname.split("/").pop();
  n.className = "appbar no-print"; n.setAttribute("aria-label", "Menu aplikacji");
  n.innerHTML = T.map(([h, t, d]) => `<a href="${h}"${h === tu ? ' aria-current="page"' : ""}>${I(d)}<span>${t}</span></a>`).join("");
  document.body.append(n);
  document.documentElement.classList.add("app");
  document.querySelectorAll(".site-header .logo").forEach((a) => { a.href = "aplikacja.html"; });
  const off = document.createElement("p");
  off.className = "offline no-print"; off.setAttribute("role", "status");
  off.textContent = "Brak internetu – zapisane narzędzia działają dalej, ale sprawdzenie konta i wysłanie zgłoszenia wymaga sieci.";
  const stan = () => { off.hidden = navigator.onLine; };
  document.body.prepend(off); stan(); addEventListener("online", stan); addEventListener("offline", stan);
  try { if (!sessionStorage.getItem("zwf_app")) { sessionStorage.setItem("zwf_app", "1"); track("app_open"); } } catch {}
})();
if ("serviceWorker" in navigator && (IN_APP || /\/aplikacja\.html$/.test(location.pathname))) navigator.serviceWorker.register("sw.js").catch(() => {});
