"use strict";
// Sprawdź stronę firmy: Mozilla Observatory (nagłówki, HTTPS) + Google PageSpeed Insights (wymaga klucza API ograniczonego do zyskwfirmie.pl).
const PSI_KEY = ""; // klucz Google API (PageSpeed Insights), ograniczony do strony zyskwfirmie.pl
const $ = (id) => document.getElementById(id);
const msg = (c, t) => { const m = $("wMsg"); m.className = c ? `msg show ${c}` : "msg"; m.textContent = t || ""; };
function cleanHost(v) {
  let h = v.trim().toLowerCase();
  if (h.includes("@") && !h.includes("/")) h = h.split("@").pop();
  h = h.replace(/^https?:\/\//, "").split(/[\/?#]/)[0].replace(/:\d+$/, "");
  return /^[a-z0-9ąćęłńóśźż-]+(\.[a-z0-9ąćęłńóśźż-]+)+$/.test(h) ? h : "";
}
// Opisy testów Observatory prostym językiem: [tytuł, co oznacza brak, poziom gdy nie przechodzi]
const OBS = {
  "redirection": ["Przekierowanie na HTTPS", "Strona nie przekierowuje automatycznie na bezpieczne połączenie (https). Odwiedzający mogą trafić na wersję bez szyfrowania.", 3],
  "strict-transport-security": ["Wymuszanie HTTPS (HSTS)", "Przeglądarka nie dostaje polecenia, żeby zawsze łączyć się bezpiecznie. Zwykle włącza się to jednym ustawieniem w hostingu lub wtyczce.", 2],
  "x-frame-options": ["Ochrona przed osadzaniem strony", "Inna strona może wyświetlić Twoją w ramce i nakłonić odwiedzających do kliknięcia czegoś, czego nie chcą (clickjacking).", 2],
  "content-security-policy": ["Polityka bezpieczeństwa treści (CSP)", "Brak dodatkowej ochrony przed wstrzyknięciem obcego kodu na stronę. To zaawansowane ustawienie – warto, ale nie jest pilne.", 2],
  "x-content-type-options": ["Ochrona typu plików", "Brak prostego nagłówka X-Content-Type-Options – drobne, łatwe do dodania zabezpieczenie.", 2],
  "referrer-policy": ["Prywatność odnośników", "Przy przejściu na inne strony mogą być przekazywane pełne adresy podstron. Drobne ustawienie prywatności.", 2],
  "cookies": ["Bezpieczne ciasteczka", "Ciasteczka strony nie mają wszystkich zabezpieczeń (np. Secure, HttpOnly). Ważne zwłaszcza przy logowaniu i sklepach.", 2],
  "subresource-integrity": ["Integralność zewnętrznych skryptów", "Skrypty z zewnętrznych serwerów nie są zabezpieczone sumą kontrolną. Ważne, jeśli strona ładuje kod z wielu miejsc.", 2],
};
async function security(host) {
  const r = await fetch(`https://observatory-api.mdn.mozilla.net/api/v2/scan?host=${encodeURIComponent(host)}`, { method: "POST" });
  const s = await r.json();
  if (s.error) throw new Error(s.error);
  const a = await (await fetch(`https://observatory-api.mdn.mozilla.net/api/v2/analyze?host=${encodeURIComponent(host)}`)).json();
  const F = [];
  for (const [k, t] of Object.entries(a.tests || {})) {
    const d = OBS[k]; if (!d) continue;
    if (t.pass === false) F.push([d[2], d[0], d[1]]);
    else if (t.pass === true && (t.score_modifier || 0) > 0) F.push([1, d[0], "Ustawione prawidłowo."]);
  }
  if (!F.some((f) => f[0] > 1)) F.push([1, "Podstawowe zabezpieczenia w porządku", "Nie znaleźliśmy braków w nagłówkach bezpieczeństwa."]);
  F.sort((x, y) => y[0] - x[0]);
  const g = s.grade || "?";
  const lvl = /^A/.test(g) ? 1 : /^[BC]/.test(g) ? 2 : 3;
  $("wSecVerdict").className = "verdict v" + lvl;
  $("wSecVerdict").textContent = `Ocena: ${g} (${s.score}/100) – ` + ["", "strona jest dobrze zabezpieczona.", "podstawy są, ale kilka zabezpieczeń warto dodać.", "brakuje ważnych zabezpieczeń."][lvl];
  $("wSecList").innerHTML = F.map(([l, t, x]) => `<li class="sev${l}"><b>${esc(t)}</b>${esc(x)}</li>`).join("") +
    `<li class="sev1"><b>Szczegóły techniczne</b><a href="https://developer.mozilla.org/en-US/observatory/analyze?host=${encodeURIComponent(host)}" target="_blank" rel="noopener">Pełny raport Mozilla Observatory (po angielsku) →</a></li>`;
  $("wSec").classList.add("show");
}
const CAT = { performance: "Szybkość", accessibility: "Dostępność", seo: "SEO (Google)", "best-practices": "Dobre praktyki" };
function scoreCls(v) { return v >= 90 ? "v1" : v >= 50 ? "v2" : "v3"; }
async function perf(host) {
  const link = `https://pagespeed.web.dev/analysis?url=${encodeURIComponent("https://" + host)}&form_factor=mobile`;
  const fallback = (why) => {
    $("wPerfBody").innerHTML = `<p>${esc(why)}</p><div class="row-actions"><a class="btn btn-ghost" href="${link}" target="_blank" rel="noopener">Sprawdź w Google PageSpeed Insights →</a></div><p class="hint">Bezpłatne narzędzie Google. Wyniki poniżej 50 punktów oznaczają, że strona jest wolna lub ma istotne problemy.</p>`;
    $("wPerf").classList.add("show");
  };
  if (!PSI_KEY) return fallback("Szybkość, dostępność i SEO sprawdzisz w bezpłatnym narzędziu Google – otworzy się z wpisanym adresem.");
  const u = new URLSearchParams({ url: "https://" + host, strategy: "mobile", locale: "pl", key: PSI_KEY });
  ["PERFORMANCE", "ACCESSIBILITY", "SEO", "BEST_PRACTICES"].forEach((c) => u.append("category", c));
  try {
    const j = await (await fetch("https://www.googleapis.com/pagespeedonline/v5/runPagespeed?" + u)).json();
    if (j.error) throw 0;
    const L = j.lighthouseResult, C = L.categories, A = L.audits;
    const tiles = Object.keys(CAT).filter((k) => C[k]).map((k) => { const v = Math.round(C[k].score * 100); return `<div class="score ${scoreCls(v)}"><b>${v}</b><span>${CAT[k]}</span></div>`; }).join("");
    const m = ["largest-contentful-paint", "cumulative-layout-shift", "total-blocking-time"].filter((k) => A[k]).map((k) => `<li>${esc(A[k].title)}: <b>${esc(A[k].displayValue || "")}</b></li>`).join("");
    const fails = Object.values(A).filter((a) => a.score !== null && a.score < 0.5 && ["binary", "numeric", "metricSavings"].includes(a.scoreDisplayMode) && !/^(largest|cumulative|total-blocking|first-|speed-index|interactive|max-potential)/.test(a.id)).slice(0, 8);
    $("wPerfBody").innerHTML = `<div class="scores">${tiles}</div><ul class="metrics">${m}</ul>` +
      (fails.length ? `<h3>Najważniejsze do poprawy</h3><ul class="findings sec-findings">${fails.map((a) => `<li class="sev2"><b>${esc(a.title)}</b>${a.displayValue ? esc(a.displayValue) : ""}</li>`).join("")}</ul>` : "") +
      `<p class="hint">Wynik dla telefonu. Pełny raport: <a href="${link}" target="_blank" rel="noopener">Google PageSpeed Insights →</a></p>`;
    $("wPerf").classList.add("show");
  } catch { fallback("Nie udało się teraz pobrać wyniku z Google. Sprawdź stronę bezpośrednio w narzędziu Google:"); }
}
async function check() {
  const host = cleanHost($("wUrl").value);
  if (!host) { msg("warn", "Wpisz adres strony, np. mojafirma.pl"); return; }
  ["wSec", "wPerf", "wMore"].forEach((id) => $(id).classList.remove("show"));
  $("wCheck").disabled = true; msg("ok", "Sprawdzam… to może potrwać do minuty.");
  $("wDomLink").href = "domena.html?d=" + encodeURIComponent(host.replace(/^www\./, ""));
  const res = await Promise.allSettled([security(host), perf(host)]);
  if (res[0].status === "rejected") { $("wSecVerdict").className = "verdict v2"; $("wSecVerdict").textContent = "Nie udało się sprawdzić zabezpieczeń – strona nie odpowiada albo adres jest błędny."; $("wSecList").innerHTML = ""; $("wSec").classList.add("show"); }
  $("wMore").classList.add("show");
  track("website");
  msg("", ""); $("wCheck").disabled = false;
  $("wSec").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("wCheck").addEventListener("click", check);
$("wUrl").addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
$("wPrint").addEventListener("click", () => window.print());
const q = new URLSearchParams(location.search).get("u"); if (q) { $("wUrl").value = q; check(); }
