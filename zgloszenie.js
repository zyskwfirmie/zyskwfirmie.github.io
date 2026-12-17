"use strict";
// Zgłoszenie sprawy IT – składa treść wiadomości; wysyła ją użytkownik ze swojej poczty (mailto). Nic nie trafia na serwer.
const $ = (id) => document.getElementById(id);
const v = (id) => $(id).value.trim();
const msg = (c, t) => { const m = $("zMsg"); m.className = `msg show ${c}`; m.textContent = t; };
// Gotowe zgłoszenia z linków „zrobimy to za Ciebie” (?temat=…, opcjonalnie &domena=…)
const PRESETS = {
  przeglad: ["Poczta, Microsoft 365, Google", "Proszę o wycenę: przegląd bezpieczeństwa Microsoft 365 w mojej firmie z raportem PDF (zdalnie). Liczba osób: "],
  opieka: ["Poczta, Microsoft 365, Google", "Proszę o wycenę: stała opieka nad Microsoft 365 / IT w mojej firmie (zdalnie, kontakt mailowy). Liczba osób: "],
  chmura: ["Program lub automatyzacja na zamówienie", "Proszę o wycenę: chmura / automatyzacja (AWS, Terraform, CI/CD, skrypty). Krótki opis zadania: "],
  m365: ["Poczta, Microsoft 365, Google", "Proszę o wycenę: uporządkowanie i zabezpieczenie Microsoft 365 w mojej firmie (zrobione za mnie, zdalnie). Liczba osób: "],
  dmarc: ["Poczta, Microsoft 365, Google", "Proszę o wycenę: ustawienie SPF, DKIM i DMARC dla domeny firmy (maile w spamie / ochrona przed podszywaniem). Domena: "],
  ksef: ["KSeF – uprawnienia i program do faktur", "Proszę o ustawienie KSeF od strony technicznej (250 zł, płatność po wykonaniu): logowanie, uprawnienia dla księgowej/pracowników, połączenie z programem do faktur.\n\nForma firmy (jednoosobowa / spółka – jaka): \nProgram do faktur: \nCzy masz profil zaufany, e-dowód lub podpis kwalifikowany: \nDogodne terminy: "],
  kopie: ["Kopie zapasowe i odzyskiwanie danych", "Proszę o wycenę: wdrożenie kopii zapasowych (komputery / Microsoft 365 / Google) i ewentualnie stała opieka nad kopiami. Liczba osób: "],
  wizytowka: ["Strona internetowa lub sklep", "Proszę o wycenę pakietu: domena + poczta firmowa na domenie + prosta strona-wizytówka. Branża i miasto: "],
};
(() => {
  const q = new URLSearchParams(location.search), p = PRESETS[q.get("temat")];
  if (!p) return;
  $("zType").value = p[0]; $("zMode").value = "Zdalnie";
  const dom = (q.get("domena") || "").replace(/[^a-z0-9.\-]/gi, "").slice(0, 100);
  if (!$("zDesc").value) $("zDesc").value = p[1] + (q.get("temat") === "dmarc" ? dom : "");
})();
const subject = () => `Zgłoszenie IT: ${v("zType")}${v("zUrgent").startsWith("Pilne") ? " – PILNE" : ""}`;
function body() {
  return [
    `Czego dotyczy: ${v("zType")}`, `Forma pomocy: ${v("zMode")}`, `Jak pilne: ${v("zUrgent")}`, `Miejscowość: ${v("zCity") || "—"}`, "",
    "Opis:", v("zDesc"), "",
    `Imię: ${v("zName")}`, `Firma: ${v("zFirm") || "—"}`, `Telefon: ${v("zPhone") || "—"}`, `Preferowany kontakt: ${v("zPref")}`,
    `Zgoda na przekazanie zaufanemu wykonawcy: ${$("zShare").checked ? "TAK" : "NIE"}`, "",
    "Proszę o kontakt w tej sprawie. Dane z tej wiadomości mogą być wykorzystane wyłącznie do obsługi zgłoszenia (zyskwfirmie.pl/polityka-prywatnosci.html#zgloszenia).",
  ].join("\n");
}
function valid() {
  if (v("zDesc").length < 10) { $("zDesc").focus(); msg("warn", "Opisz krótko, co się dzieje."); return false; }
  if (!v("zName")) { $("zName").focus(); msg("warn", "Wpisz imię."); return false; }
  if ($("zPref").value === "Telefon" && !v("zPhone")) { $("zPhone").focus(); msg("warn", "Podaj telefon albo wybierz kontakt e-mailem."); return false; }
  if (/has[łl]o\s*[:=]/i.test(v("zDesc"))) { $("zDesc").focus(); msg("warn", "Wygląda na to, że w opisie jest hasło – usuń je, nie wysyłaj haseł e-mailem."); return false; }
  return true;
}
$("zSend").addEventListener("click", () => {
  if (!valid()) return;
  track("it_request");
  location.href = `mailto:kontakt@zyskwfirmie.pl?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(body())}`;
  msg("ok", "Otworzyliśmy Twój program pocztowy – sprawdź wiadomość i kliknij Wyślij. Jeśli nic się nie otworzyło, użyj „Skopiuj treść”.");
});
$("zCopy").addEventListener("click", async () => {
  if (!valid()) return;
  try { await navigator.clipboard.writeText(`Temat: ${subject()}\n\n${body()}`); track("it_request"); msg("ok", "Skopiowano. Wklej do nowej wiadomości na kontakt@zyskwfirmie.pl."); }
  catch { msg("warn", "Nie udało się skopiować – napisz bezpośrednio na kontakt@zyskwfirmie.pl."); }
});
