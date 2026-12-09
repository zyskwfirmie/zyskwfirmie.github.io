"use strict";
// Test bezpieczeństwa Microsoft 365 – działa w przeglądarce, nic nie wysyła automatycznie.
// Instrukcje naprawy (płatna część) NIE są w tym pliku.

const SEC_Q = [
  { id: 1, s: "MFA dla wszystkich", sev: 3, q: "Czy wszyscy użytkownicy logują się z dodatkowym potwierdzeniem (MFA), np. kodem w aplikacji Authenticator?",
    why: "Bez MFA wystarczy wykradzione hasło, by ktoś przejął skrzynkę i wysłał Twoim klientom fałszywą fakturę." },
  { id: 2, s: "Konta byłych pracowników zablokowane", sev: 3, q: "Czy konta byłych pracowników są zablokowane lub usunięte?",
    why: "Aktywne konto byłego pracownika to otwarte drzwi do poczty i plików firmy – i często opłacana licencja." },
  { id: 3, s: "Dostęp administratora w rękach firmy", sev: 3, q: "Czy dostęp administratora do Microsoft 365 jest w rękach firmy (a nie tylko jednej osoby lub firmy zewnętrznej)?",
    why: "Gdy jedyny administrator odejdzie lub przestanie odbierać telefon, firma traci kontrolę nad własną pocztą i danymi." },
  { id: 4, s: "Blokada przekazywania poczty na zewnątrz", sev: 3, q: "Czy zablokowane jest automatyczne przekazywanie poczty na zewnętrzne adresy?",
    why: "Przestępcy po włamaniu ustawiają ciche przekierowanie poczty i miesiącami czytają korespondencję firmy." },
  { id: 5, s: "Kopia zapasowa poczty i plików", sev: 2, q: "Czy masz kopię zapasową poczty i plików z Microsoft 365 (poza samym Microsoft 365)?",
    why: "Microsoft przechowuje usunięte dane tylko przez ograniczony czas – po pomyłce, ataku lub odejściu pracownika dane mogą przepaść." },
  { id: 6, s: "Najwyżej 2–4 administratorów globalnych", sev: 2, q: "Czy uprawnienia administratora globalnego ma najwyżej 2–4 osoby?",
    why: "Każde konto administratora to cel ataku – im mniej takich kont, tym mniejsze ryzyko." },
  { id: 7, s: "Osobne konto administratora", sev: 2, q: "Czy administrator używa osobnego konta do administracji (innego niż codzienne konto z pocztą)?",
    why: "Codzienne konto dostaje najwięcej phishingu – jeśli ma uprawnienia administratora, jedno kliknięcie może kosztować całą firmę." },
  { id: 8, s: "Stare metody logowania wyłączone", sev: 2, q: "Czy wyłączone są stare metody logowania do poczty (POP, IMAP, uwierzytelniony SMTP), jeśli nikt ich nie potrzebuje?",
    why: "Stare protokoły omijają MFA – to ulubiona droga ataków na hasła." },
  { id: 9, s: "SPF, DKIM i DMARC", sev: 2, q: "Czy Twoja domena ma ustawione SPF, DKIM i DMARC?",
    why: "Bez nich łatwiej podszyć się pod Twoją firmę w mailach, a Twoje wiadomości częściej trafiają do spamu." },
  { id: 10, s: "Ograniczone udostępnianie „każdemu z linkiem”", sev: 2, q: "Czy udostępnianie plików „każdemu, kto ma link” (bez logowania) jest wyłączone lub ograniczone?",
    why: "Link „dla każdego” przekazany dalej daje dostęp do pliku obcym osobom – bez śladu, kto otworzył." },
  { id: 11, s: "Brak samodzielnej zgody na aplikacje", sev: 2, q: "Czy pracownicy NIE mogą sami dawać zewnętrznym aplikacjom dostępu do firmowych danych?",
    why: "Fałszywe aplikacje proszące o „zgodę” to popularny sposób przejęcia danych – nawet przy włączonym MFA." },
  { id: 12, s: "Przegląd licencji w ostatnich 3 mies.", sev: 1, q: "Czy w ostatnich 3 miesiącach ktoś sprawdzał listę opłacanych licencji i aktywnych użytkowników?",
    why: "Nieużywane licencje to czysta strata – a przegląd przy okazji wyłapuje zapomniane konta." },
];
const SEV_LABEL = { 3: "Pilne", 2: "Ważne", 1: "Porządkowe" };

const qBox = document.getElementById("secQuestions");
qBox.innerHTML = SEC_Q.map((x) => `
  <fieldset class="secq" data-id="${x.id}">
    <legend><span class="qn">${x.id}.</span> ${x.q}</legend>
    <label><input type="radio" name="q${x.id}" value="T"> Tak</label>
    <label><input type="radio" name="q${x.id}" value="N"> Nie</label>
    <label><input type="radio" name="q${x.id}" value="W"> Nie wiem</label>
  </fieldset>`).join("");

let lastAnswers = "";

function readAnswers() {
  return SEC_Q.map((x) => (document.querySelector(`input[name=q${x.id}]:checked`) || {}).value || "-").join("");
}

function showSec() {
  const ans = readAnswers();
  const res = document.getElementById("secResult");
  const missing = [...ans].filter((c) => c === "-").length;
  if (missing) {
    document.getElementById("secScore").textContent = `Odpowiedz na wszystkie pytania (brakuje ${missing}).`;
    document.getElementById("secSummary").textContent = "Jeśli nie wiesz – zaznacz „Nie wiem”. To też jest ważna informacja.";
    document.getElementById("secList").innerHTML = "";
    document.getElementById("secOffer").hidden = true;
    res.classList.add("show");
    return;
  }
  lastAnswers = ans;
  const ok = [...ans].filter((c) => c === "T").length;
  const problems = SEC_Q.filter((x, i) => ans[i] !== "T").sort((a, b) => b.sev - a.sev);
  const urgent = problems.filter((x) => x.sev === 3).length;
  document.getElementById("secScore").textContent = `${ok} / ${SEC_Q.length}`;
  document.getElementById("secSummary").textContent = !problems.length
    ? "Świetnie – podstawy bezpieczeństwa wyglądają dobrze. Warto powtarzać przegląd co kilka miesięcy."
    : `${problems.length} ${problems.length === 1 ? "obszar wymaga" : (problems.length < 5 ? "obszary wymagają" : "obszarów wymaga")} uwagi` + (urgent ? `, w tym ${urgent} pilne.` : ".") + " „Nie wiem” liczymy jak problem – lepiej sprawdzić.";
  document.getElementById("secList").innerHTML = problems.map((x) => {
    const i = SEC_Q.indexOf(x);
    return `<li class="sev${x.sev}"><span class="tag">${SEV_LABEL[x.sev]}${ans[i] === "W" ? " · do sprawdzenia" : ""}</span><b>${esc(x.q.replace(/^Czy /, "").replace(/\?$/, ""))}</b>${esc(x.why)}</li>`;
  }).join("");
  document.getElementById("secOffer").hidden = !problems.length;
  res.classList.add("show");
  res.scrollIntoView({ behavior: "smooth", block: "start" });
  track("sec_test");
}

function secMailBody() {
  const lines = SEC_Q.map((x, i) => `${x.id}. ${x.s}: ${{ T: "Tak", N: "Nie", W: "Nie wiem" }[lastAnswers[i]]}`);
  return "Dzień dobry,\n" + (secDfyOn() ? "proszę o bezpłatną wycenę naprawy Microsoft 365 w mojej firmie (zdalnie, kontakt mailowy)." : "zamawiam pakiet naprawczy Microsoft 365 dla mojej firmy (79 zł). Proszę o potwierdzenie zamówienia i dane do przelewu.") + "\n\nNazwa firmy (opcjonalnie): \n\nMoje odpowiedzi:\n" + lines.join("\n") +
    (document.getElementById("secDfy") && document.getElementById("secDfy").checked ? "\n\nPROSZĘ O WYCENĘ: wolę, żeby ktoś zrobił to za mnie (zdalnie, płatnie, kontakt mailowy)." : "") +
    "\n\n---TEST---\n" + JSON.stringify({ v: 1, a: lastAnswers }) + "\n---KONIEC---\n\nWysyłając tę wiadomość zgadzam się na wykorzystanie powyższych odpowiedzi do przygotowania " + (secDfyOn() ? "wyceny." : "pakietu.");
}
function secMsg(cls, text) { const m = document.getElementById("secMsg"); m.className = `msg show ${cls}`; m.textContent = text; }
const SEC_SUBJECT_PKG = "Zamówienie: pakiet naprawczy M365 – ZyskWFirmie";
const SEC_SUBJECT_DFY = "Wycena: zrobię to za Ciebie (M365) – ZyskWFirmie";
const secDfyOn = () => !!(document.getElementById("secDfy") && document.getElementById("secDfy").checked);
const secSubject = () => (secDfyOn() ? SEC_SUBJECT_DFY : SEC_SUBJECT_PKG);
if (document.getElementById("secDfy")) document.getElementById("secDfy").addEventListener("change", () => {
  document.getElementById("secSend").textContent = secDfyOn() ? "Wyślij odpowiedzi i poproś o wycenę" : "Zamów pakiet – 79 zł";
});

document.getElementById("secCalc").addEventListener("click", showSec);
document.getElementById("secSend").addEventListener("click", () => {
  if (!lastAnswers) return;
  const url = `mailto:kontakt@zyskwfirmie.pl?subject=${encodeURIComponent(secSubject())}&body=${encodeURIComponent(secMailBody())}`;
  if (url.length > 1800) secMsg("warn", "Jeśli w otwartej wiadomości brakuje końcówki z odpowiedziami, użyj przycisku „Skopiuj treść maila” i wklej ją do nowej wiadomości.");
  track("sec_send");
  location.href = url;
});
document.getElementById("secCopy").addEventListener("click", async () => {
  if (!lastAnswers) return;
  try {
    await navigator.clipboard.writeText(secMailBody());
    track("sec_send");
    secMsg("ok", "Skopiowano. Wklej (Ctrl+V) do nowej wiadomości na kontakt@zyskwfirmie.pl, temat: „" + secSubject() + "”.");
  } catch {
    secMsg("warn", "Nie udało się skopiować automatycznie. Napisz na kontakt@zyskwfirmie.pl.");
  }
});
