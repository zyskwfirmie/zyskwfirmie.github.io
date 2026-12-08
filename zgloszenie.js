"use strict";
// Zgłoszenie sprawy IT – składa treść wiadomości; wysyła ją użytkownik ze swojej poczty (mailto). Nic nie trafia na serwer.
const $ = (id) => document.getElementById(id);
const v = (id) => $(id).value.trim();
const msg = (c, t) => { const m = $("zMsg"); m.className = `msg show ${c}`; m.textContent = t; };
if (new URLSearchParams(location.search).get("temat") === "m365") {
  $("zType").value = "Poczta, Microsoft 365, Google";
  $("zMode").value = "Zdalnie";
  if (!$("zDesc").value) $("zDesc").value = "Proszę o wycenę: uporządkowanie i zabezpieczenie Microsoft 365 w mojej firmie (zrobione za mnie, zdalnie). Liczba osób: ";
}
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
