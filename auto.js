"use strict";
// Auto w firmie – szacunek pierwszego roku leasingu operacyjnego auta osobowego w JDG. Wszystko w przeglądarce.
const $ = (id) => document.getElementById(id);
const VAT = 0.23;
const RATES = { lin: [0.19, 0.049, "liniowy 19% + zdrowotna 4,9%"], s12: [0.12, 0.09, "skala 12% + zdrowotna 9%"], s32: [0.32, 0.09, "skala 32% + zdrowotna 9%"], rycz: [0, 0, "ryczałt"] };
const zg = (n) => Math.round(n).toLocaleString("pl-PL") + " zł";
function calc() {
  const tax = $("aTax").value, czynny = $("aVat").value === "czynny", mix = $("aUse").value === "mix";
  const income = num($("aIncome").value), limit = Number($("aType").value), value = num($("aValue").value);
  const R = num($("aRate").value), W = num($("aFirst").value), E = num($("aRun").value), I = num($("aIns").value);
  const vatShare = czynny ? (mix ? 0.5 : 1) : 0;              // ile VAT odzyskujesz
  const valForLimit = czynny ? value : value * (1 + VAT);     // limit porównujemy z wartością, która jest kosztem
  const L = valForLimit > 0 ? Math.min(1, limit / valForLimit) : 1;
  const leaseNet = 12 * R + W;
  const leaseGross = leaseNet * (1 + VAT);
  const leaseVatBack = leaseNet * VAT * vatShare;
  const leaseCost = (leaseGross - leaseVatBack) * L;
  const runGross = 12 * E + I;
  const runVatBack = (runGross / (1 + VAT)) * VAT * vatShare;
  const runCost = (runGross - runVatBack) * (mix ? 0.75 : 1);
  const costs = leaseCost + runCost;
  const [pit, zdr, label] = RATES[tax];
  const used = tax === "rycz" ? 0 : Math.min(costs, income);
  const save = used * (pit + zdr);
  const vatBack = leaseVatBack + runVatBack;
  const spend = leaseGross + runGross;
  const net = spend - save - vatBack;
  return { tax, label, income, L, limit, valForLimit, costs, used, save, vatBack, spend, net, loss: Math.max(0, costs - income), czynny, mix, ok: spend > 0 };
}
function render() {
  const r = calc();
  if (!r.ok) { $("aVerdict").className = "verdict v2"; $("aVerdict").textContent = "Wpisz ratę leasingu i koszty auta, a pokażemy wynik."; $("aTable").innerHTML = ""; $("aNotes").innerHTML = ""; return; }
  const pct = r.spend ? Math.round(((r.save + r.vatBack) / r.spend) * 100) : 0;
  const rows = [
    ["Wydasz na auto w roku (brutto)", zg(r.spend)],
    ["Koszty, które możesz odliczyć", r.tax === "rycz" ? "0 zł (ryczałt)" : zg(r.costs)],
    ["Z tego zmniejszą podatek (do wysokości dochodu)", zg(r.used)],
    [`Oszczędność na podatku i składce (${r.label})`, "− " + zg(r.save)],
  ];
  if (r.czynny) rows.push([`Odzyskany VAT (${r.mix ? "50%" : "100%"})`, "− " + zg(r.vatBack)]);
  rows.push(["<b>Auto realnie kosztuje Cię</b>", `<b>${zg(r.net)}</b>`]);
  $("aTable").innerHTML = "<tbody>" + rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("") + "</tbody>";
  let v, cls;
  if (r.tax === "rycz") { cls = "v3"; v = "Na ryczałcie auto nie zmniejsza podatku – płacisz za nie całą kwotę."; }
  else if (r.loss > 0 && r.used === 0) { cls = "v3"; v = "Firma nie ma dochodu, od którego odliczysz auto – w tym roku nie oszczędzasz nic."; }
  else if (r.loss > 0) { cls = "v2"; v = `Oszczędzasz ok. ${pct}% wydatków, ale część kosztów (${zg(r.loss)}) przekracza dochód firmy i w tym roku nic nie daje.`; }
  else { cls = "v1"; v = `Oszczędzasz ok. ${pct}% wydatków na auto – resztę, ${zg(r.net)}, płacisz z własnej kieszeni.`; }
  $("aVerdict").className = "verdict " + cls; $("aVerdict").textContent = v;
  const N = [];
  if (r.L < 1) N.push(`Auto jest droższe niż limit ${zg(r.limit)} – raty odliczasz tylko w ${Math.round(r.L * 100)}%.`);
  if (r.loss > 0 && r.tax !== "rycz") N.push("Stratę firmy możesz odliczyć od dochodu w kolejnych 5 latach (w jednym roku do 50% straty albo jednorazowo do 5 mln zł) – ale tylko jeśli firma zacznie zarabiać.");
  N.push("Koszty firmy nie zmniejszają podatku z etatu – liczy się wyłącznie dochód firmy.");
  if (r.tax !== "rycz") N.push("Oszczędność na składce zdrowotnej dotyczy dochodu powyżej minimalnej podstawy – przy małym dochodzie może być mniejsza.");
  $("aNotes").innerHTML = N.map((n) => `<p class="hint">${esc(n)}</p>`).join("");
}
document.querySelector("main").addEventListener("input", render);
document.querySelector("main").addEventListener("change", render);
$("aPrint").addEventListener("click", () => { track("car"); window.print(); });
render();
