"use strict";
// Doradca pakietu Microsoft 365 – wszystko liczy się w przeglądarce.
// Ceny ORIENTACYJNE (netto, za osobę/mies., umowa roczna) – użytkownik może je poprawić. Aktualizować przy zmianach cennika.
const M365_PRICES = { basic: 27, std: 58, prem: 98, e3: 160 };
const PLAN_PL = { basic: "Business Basic", std: "Business Standard", prem: "Business Premium", e3: "E3" };
const $ = (id) => document.getElementById(id);
const ids = { basic: "pBasic", std: "pStd", prem: "pPrem", e3: "pE3" };
for (const k in ids) $(ids[k]).value = String(M365_PRICES[k]).replace(".", ",");
const radio = (n) => (document.querySelector(`input[name="${n}"]:checked`) || {}).value || "unk";
const int = (id) => Math.floor(num($(id).value));

function advise() {
  const p = {}; for (const k in ids) p[k] = num($(ids[k]).value) || M365_PRICES[k];
  const users = int("aUsers");
  let plan = $("aPlan").value; const planUnknown = plan === "unk"; if (planUnknown) plan = "std";
  const term = $("aTerm").value;
  const shared = Math.min(int("aShared"), users);
  const inactive = Math.min(int("aInactive"), Math.max(0, users - shared));
  const active = Math.max(0, users - shared - inactive);
  const desktop = Math.min(int("aDesktop"), active);
  const devices = radio("aDevices"), sens = radio("aSens");
  const needPrem = devices === "yes" || sens === "yes";
  const maybePrem = !needPrem && (devices === "unk" || sens === "unk");

  const now = users * p[plan];
  let mix, mixText;
  if (needPrem) {
    // Premium zawiera aplikacje desktopowe – dla aktywnych użytkowników, którzy pracują na firmowych urządzeniach.
    mix = active * p.prem; mixText = `${active} × Business Premium`;
  } else {
    mix = desktop * p.std + (active - desktop) * p.basic;
    mixText = [desktop ? `${desktop} × Business Standard` : "", active - desktop ? `${active - desktop} × Business Basic` : ""].filter(Boolean).join(" + ") || "0 licencji";
  }
  const save = now - mix;
  const L = [];
  if (inactive > 0) L.push({ c: "", t: `Licencje nieaktywnych osób: ${inactive}`, x: `To ${zl(inactive * p[plan])} miesięcznie za licencje, z których nikt nie korzysta. Zanim odbierzesz licencję, zachowaj pocztę i pliki – skrzynkę możesz zamienić na współdzieloną, a pliki przenieść do SharePointa lub OneDrive kierownika.` });
  if (shared > 0) L.push({ c: "", t: `Skrzynki wspólne z licencją: ${shared}`, x: `Skrzynka współdzielona (np. biuro@) do 50 GB zwykle nie potrzebuje licencji – oszczędzasz ${zl(shared * p[plan])} miesięcznie. Pracownicy widzą ją w swoim Outlooku. Wymaga licencji, jeśli ma archiwum, ponad 50 GB albo ktoś loguje się na nią bezpośrednio.` });
  if (!needPrem && active - desktop > 0 && (plan === "std" || plan === "prem" || plan === "e3"))
    L.push({ c: "", t: `${active - desktop} os. może mieć tańszy Business Basic`, x: `Basic ma pocztę 50 GB, Teams, OneDrive 1 TB i Worda/Excela w przeglądarce i na telefonie. Różnica: ${zl((p[plan] - p.basic) * (active - desktop))} miesięcznie. W jednej firmie można mieszać pakiety.` });
  if (plan === "prem" && !needPrem && !maybePrem)
    L.push({ c: "check", t: "Płacisz za Business Premium, ale z Twoich odpowiedzi nie wynika, że go potrzebujesz", x: "Premium to głównie zarządzanie urządzeniami (Intune), Defender for Business i dostęp warunkowy. Jeśli te funkcje nie są jeszcze używane, porozmawiaj z osobą lub firmą, która dba o Twoje IT: albo warto je włączyć, albo przejść na tańszy pakiet." });
  if (plan === "e3") L.push({ c: "check", t: "Masz pakiet E3 – przeznaczony dla dużych firm", x: "Do 300 osób pakiety Business zwykle dają to samo taniej. Przy zmianie z E na Business potrzebna jest migracja licencji – zrób ją przy odnowieniu, z partnerem." });
  if (needPrem && plan !== "prem") L.push({ c: "check", t: "Z Twoich odpowiedzi wynika, że Business Premium może być wart dopłaty", x: "Chroni dane na zgubionych laptopach i blokuje logowania z nieznanych urządzeń. To wydatek, ale często tańszy niż osobny antywirus firmowy i system do zarządzania laptopami." });
  if (maybePrem) L.push({ c: "check", t: "Nie wiesz, czy potrzebujesz Premium?", x: "Zrób nasz test bezpieczeństwa Microsoft 365 – pokaże, czy masz luki, które Premium pomaga zamknąć." });
  if (desktop > 0 && plan === "basic") L.push({ c: "check", t: "Osoby z Business Basic nie mają aplikacji na komputer", x: `Jeśli ${desktop} os. instaluje Office z innego źródła (stare licencje, prywatne konta), sprawdź legalność – Business Standard dla tych osób może być najprostszym rozwiązaniem.` });
  if (term === "m") L.push({ c: "check", t: "Umowa miesięczna jest zwykle droższa o ok. 20%", x: "Microsoft (i partnerzy) liczą wyższą cenę za możliwość wypowiedzenia w każdej chwili. Jeśli liczba osób jest stabilna, umowa roczna zwykle wychodzi taniej. Elastyczność zostaw dla kilku licencji „na rotację”." });
  if (planUnknown) L.push({ c: "check", t: "Przyjęliśmy, że masz Business Standard", x: "To najczęstszy pakiet. Sprawdź na fakturze i popraw wybór, żeby wynik był dokładny." });
  if (!L.length) L.push({ c: "", t: "Wygląda na dobrze dopasowane", x: "Z Twoich odpowiedzi nie wynika, że przepłacasz za pakiety. Sprawdź jeszcze raz za rok albo przy zmianie liczby osób." });

  const own = Object.keys(ids).some((k) => num($(ids[k]).value) !== M365_PRICES[k]);
  $("rPriceNote").textContent = own ? "Wynik policzony na cenach wpisanych przez Ciebie." : "Wynik policzony na cenach orientacyjnych – rzeczywista kwota zależy od Twojej umowy. Dla dokładnego wyniku wpisz ceny z faktury.";
  $("rNow").textContent = zl(now) + " / mies.";
  $("rNowD").textContent = `${users} × ${PLAN_PL[plan]}`;
  $("rNew").textContent = zl(mix) + " / mies.";
  $("rNewD").textContent = mixText;
  $("rSave").textContent = save > 0 ? zl(save * 12) + " / rok" : "0 zł";
  $("rSaveD").textContent = save > 0 ? `${zl(save)} miesięcznie` : (save < 0 ? `Dopłata ${zl(-save)} / mies. – za ochronę, której dziś brakuje` : "");
  $("rList").innerHTML = L.map((f) => `<li class="${f.c}"><b>${esc(f.t)}</b>${esc(f.x)}</li>`).join("") +
    `<li class="before"><b>Zanim zmienisz pakiet</b>1) przy umowie rocznej zaplanuj zmianę na datę odnowienia, 2) uprzedź osoby, którym znikną aplikacje na komputerze – pliki zostają w OneDrive, 3) zmień liczbę licencji dopiero po przeniesieniu danych z kont, które usuwasz.</li>`;
  $("aResult").classList.add("show");
  $("aResult").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("aCalc").addEventListener("click", () => {
  if (!int("aUsers")) { $("aUsers").focus(); $("aUsers").placeholder = "wpisz liczbę osób"; return; }
  advise(); track("advisor");
});
$("aPrint").addEventListener("click", () => window.print());
