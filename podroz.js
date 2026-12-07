"use strict";
// Podróż służbowa – rozliczenie delegacji krajowej (rozporządzenie MRPiPS z 29.01.2013). Wszystko w przeglądarce.
const $ = (id) => document.getElementById(id);
const zg = (n) => n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " zł";
const int = (v) => Math.floor(num(v));
const r2 = (n) => Math.round(n * 100) / 100;

// Liczba diet: do 24 h: <8 h 0, 8–12 h 0,5, >12 h 1. Powyżej 24 h: pełne doby + reszta do 8 h 0,5, ponad 8 h 1.
function dietUnits(h) {
  if (h <= 0) return 0;
  if (h <= 24) return h < 8 ? 0 : h <= 12 ? 0.5 : 1;
  const full = Math.floor(h / 24), rest = h - full * 24;
  return full + (rest === 0 ? 0 : rest <= 8 ? 0.5 : 1);
}
function compute() {
  const s = $("dStart").value ? new Date($("dStart").value) : null, e = $("dEnd").value ? new Date($("dEnd").value) : null;
  const h = s && e ? (e - s) / 3600000 : 0;
  const diet = num($("dDiet").value) || 45;
  const units = dietUnits(h), days = h > 0 ? Math.ceil(h / 24) : 0;
  const dietGross = r2(units * diet);
  const meals = r2((int($("dB").value) * 0.25 + int($("dL").value) * 0.5 + int($("dS").value) * 0.25) * diet);
  const dietNet = Math.max(0, r2(dietGross - meals));
  const hotel = num($("dHotel").value), hotelN = int($("dHotelN").value), noBill = int($("dNoBill").value);
  const noBillAmt = r2(noBill * diet * 1.5);
  const local = $("dLocal").checked ? r2(days * diet * 0.2) : 0;
  const car = $("dMode").value === "car", km = car ? num($("dKm").value) : 0, rate = Number($("dCar").value);
  const kmAmt = r2(km * rate);
  const tickets = num($("dTickets").value), other = num($("dOther").value), adv = num($("dAdvance").value);
  const total = r2(dietNet + hotel + noBillAmt + local + kmAmt + tickets + other);
  return { h, units, days, diet, dietGross, meals, dietNet, hotel, hotelN, noBill, noBillAmt, local, car, km, rate, kmAmt, tickets, other, adv, total, s, e };
}
const fmtDT = (d) => d ? d.toLocaleString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
function render() {
  document.querySelectorAll(".car-only").forEach((el) => { el.hidden = $("dMode").value !== "car"; });
  const r = compute();
  const hh = Math.floor(r.h), mm = Math.round((r.h - hh) * 60);
  const rows = [
    ["Wyjazd", `${esc($("dFrom").value || "—")} → ${esc($("dTo").value || "—")}`],
    ["Czas podróży", r.h > 0 ? `${fmtDT(r.s)} – ${fmtDT(r.e)} (${hh} h ${mm} min)` : "wpisz datę i godzinę wyjazdu i powrotu"],
    ["Dieta", `${String(r.units).replace(".", ",")} × ${zg(r.diet)} = ${zg(r.dietGross)}`],
  ];
  if (r.meals) rows.push(["Potrącenie za posiłki", "− " + zg(Math.min(r.meals, r.dietGross))]);
  if (r.hotel) rows.push(["Noclegi wg rachunków", zg(r.hotel) + (r.hotelN ? ` (${r.hotelN} ${r.hotelN === 1 ? "noc" : "noce"})` : "")]);
  if (r.noBill) rows.push(["Ryczałt za noclegi bez rachunku", `${r.noBill} × ${zg(r.diet * 1.5)} = ${zg(r.noBillAmt)}`]);
  if (r.local) rows.push(["Ryczałt na komunikację miejską", `${r.days} × ${zg(r.diet * 0.2)} = ${zg(r.local)}`]);
  if (r.car) rows.push(["Kilometrówka", `${String(r.km).replace(".", ",")} km × ${String(r.rate).replace(".", ",")} zł = ${zg(r.kmAmt)}`]);
  if (r.tickets) rows.push([r.car ? "Bilety / paliwo" : "Bilety / przejazdy", zg(r.tickets)]);
  if (r.other) rows.push(["Inne koszty" + ($("dOtherNote").value ? ` (${esc($("dOtherNote").value)})` : ""), zg(r.other)]);
  rows.push(["<b>Razem należności</b>", `<b>${zg(r.total)}</b>`]);
  if (r.adv) { const diff = r2(r.total - r.adv); rows.push(["Zaliczka", "− " + zg(r.adv)], [diff >= 0 ? "<b>Do wypłaty</b>" : "<b>Do zwrotu przez pracownika</b>", `<b>${zg(Math.abs(diff))}</b>`]); }
  const head = ($("dWho").value || $("dPurpose").value) ? `<caption>${esc($("dWho").value)}${$("dWho").value && $("dPurpose").value ? " – " : ""}${esc($("dPurpose").value)}</caption>` : "";
  $("dTable").innerHTML = head + "<tbody>" + rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("") + "</tbody>";
  const notes = [];
  if (r.h > 0 && r.h < 8) notes.push("Przy podróży krótszej niż 8 godzin dieta nie przysługuje.");
  if (r.hotelN && r.hotel / r.hotelN > r.diet * 20) notes.push(`Cena noclegu przekracza limit ${zg(r.diet * 20)} za dobę – nadwyżkę pracodawca może zwrócić tylko w uzasadnionych przypadkach.`);
  if (r.noBill) notes.push("Ryczałt za nocleg przysługuje, gdy nocleg trwał co najmniej 6 godzin między 21:00 a 7:00 i nie był zapewniony bezpłatnie.");
  if (r.meals > r.dietGross) notes.push("Potrącenie za posiłki nie może przekroczyć diety – przyjęliśmy 0 zł diety.");
  if (r.car) notes.push("Kilometrówka za prywatny samochód wymaga zgody pracodawcy (np. umowy na używanie pojazdu). Stawki to maksymalne kwoty z rozporządzenia.");
  $("dNotes").innerHTML = notes.map((n) => `<p class="hint">${esc(n)}</p>`).join("");
  links();
}
function links() {
  const f = $("dFrom").value.trim(), t = $("dTo").value.trim();
  const sd = $("dStart").value.slice(0, 10), ed = $("dEnd").value.slice(0, 10);
  const u = encodeURIComponent;
  const L = [];
  if (f && t) L.push(["Trasa i czas przejazdu", `https://www.google.com/maps/dir/?api=1&origin=${u(f)}&destination=${u(t)}`]);
  L.push(["Pociągi i autobusy (e-podróżnik)", "https://www.e-podroznik.pl/"], ["PKP Intercity", "https://www.intercity.pl/"]);
  if (f && t) L.push(["Loty", `https://www.google.com/travel/flights?q=${u(`loty z ${f} do ${t}${sd ? " " + sd : ""}`)}&hl=pl`]);
  if (t) {
    const bk = new URLSearchParams({ ss: t }); if (sd && ed && ed > sd) { bk.set("checkin", sd); bk.set("checkout", ed); }
    L.push(["Hotele (Booking)", "https://www.booking.com/searchresults.pl.html?" + bk], ["Noclegi i agroturystyka", `https://www.google.com/search?q=${u("noclegi agroturystyka " + t)}`]);
  }
  $("dLinks").innerHTML = L.map(([n, h]) => `<a class="btn btn-ghost" href="${esc(h)}" target="_blank" rel="noopener">${esc(n)}</a>`).join("");
}
document.querySelector("main").addEventListener("input", render);
document.querySelector("main").addEventListener("change", render);
$("dPrint").addEventListener("click", () => { track("trip"); window.print(); });
render();
