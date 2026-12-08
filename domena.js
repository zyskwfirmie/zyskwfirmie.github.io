"use strict";
// Sprawdź domenę – zapytania DNS przez dns.google (JSON, CORS) prosto z przeglądarki.
const $ = (id) => document.getElementById(id);
const PROVIDERS = [
  [/outlook\.com$|protection\.outlook\.com$/, "Microsoft 365", "include:spf.protection.outlook.com", ["selector1", "selector2"]],
  [/google\.com$|googlemail\.com$/, "Google Workspace", "include:_spf.google.com", ["google"]],
  [/ovh\.net$|ovh\.com$/, "OVH", "include:mx.ovh.com", ["ovhmo-selector-1", "ovhmo-selector-2"]],
  [/home\.pl$/, "home.pl", "include:_spf.home.pl", ["default"]],
  [/nazwa\.pl$/, "nazwa.pl", "include:_spf.nazwa.pl", ["default"]],
  [/zenbox\.pl$|cyberfolks\.pl$/, "Cyber_Folks", "include:_spf.cyberfolks.pl", ["default"]],
  [/zoho\.(eu|com)$/, "Zoho", "include:zoho.eu", ["zmail"]],
];
const EXTRA_SEL = ["default", "selector1", "selector2", "google", "k1", "s1", "s2", "mail", "dkim", "x", "ovhmo-selector-1", "ovhmo-selector-2"];
async function dns(name, type) {
  const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, { cache: "no-store" });
  if (!r.ok) throw new Error("dns");
  return r.json();
}
const txt = (j) => (j.Answer || []).filter((a) => a.type === 16).map((a) => a.data.replace(/^"|"$/g, "").replace(/"\s*"/g, ""));
function cleanDomain(v) {
  let d = v.trim().toLowerCase();
  if (d.includes("@")) d = d.split("@").pop();
  d = d.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[\/?#:]/)[0];
  return /^[a-z0-9ąćęłńóśźż-]+(\.[a-z0-9ąćęłńóśźż-]+)+$/.test(d) ? d : "";
}
const msg = (c, t) => { const m = $("dMsg"); m.className = c ? `msg show ${c}` : "msg"; m.textContent = t || ""; };
const code = (s) => `<code class="rec-code">${esc(s)}</code>`;

async function check() {
  const d = cleanDomain($("dDomain").value);
  if (!d) { msg("warn", "Wpisz domenę, np. mojafirma.pl albo adres e-mail."); return; }
  msg("", "Sprawdzam…"); $("dCheck").disabled = true;
  try {
    const [mx, root, dm] = await Promise.all([dns(d, "MX"), dns(d, "TXT"), dns("_dmarc." + d, "TXT")]);
    if (mx.Status === 3 && root.Status === 3) { msg("warn", "Taka domena nie istnieje. Sprawdź pisownię."); return; }
    const mxHosts = (mx.Answer || []).filter((a) => a.type === 15).map((a) => a.data.split(" ").pop().replace(/\.$/, "").toLowerCase());
    const prov = PROVIDERS.find(([re]) => mxHosts.some((h) => re.test(h)));
    const spfs = txt(root).filter((t) => /^v=spf1/i.test(t));
    const dmarc = txt(dm).find((t) => /^v=DMARC1/i.test(t));
    const sels = [...new Set([...(prov ? prov[3] : []), ...EXTRA_SEL])];
    const dk = await Promise.all(sels.map((s) => dns(`${s}._domainkey.${d}`, "TXT").then((j) => ((j.Answer || []).length ? s : null)).catch(() => null)));
    const dkFound = dk.filter(Boolean);
    render(d, { mxHosts, prov, spfs, dmarc, dkFound, dnssec: !!root.AD });
    track("domain");
    msg("", "");
  } catch { msg("warn", "Nie udało się połączyć z serwerem DNS. Sprawdź internet i spróbuj ponownie."); }
  finally { $("dCheck").disabled = false; }
}

function render(d, r) {
  const F = []; let worst = 1;
  const add = (lvl, title, text) => { F.push({ lvl, title, text }); worst = Math.max(worst, lvl); };
  if (!r.mxHosts.length) add(2, "Domena nie odbiera poczty", "Brak rekordów MX. Jeśli nie używasz tej domeny do poczty, zabezpiecz ją wpisami poniżej, żeby nikt nie wysyłał maili w jej imieniu.");
  else add(1, "Poczta: " + (r.prov ? r.prov[1] : "inny dostawca"), "Serwery poczty: " + r.mxHosts.slice(0, 3).join(", ") + (r.mxHosts.length > 3 ? "…" : ""));

  let spfFix = "";
  if (!r.spfs.length) { add(3, "Brak SPF", "Każdy serwer na świecie może wysyłać pocztę jako Twoja domena. To podstawowe zabezpieczenie – dodaj je."); spfFix = `v=spf1 ${r.prov ? r.prov[2] : "include:…"} -all`; }
  else if (r.spfs.length > 1) { add(3, "Kilka rekordów SPF", "Domena ma więcej niż jeden wpis SPF – serwery odbiorców traktują to jako błąd. Połącz je w jeden."); }
  else {
    const s = r.spfs[0], all = (s.match(/[-~?+]all\b/) || [""])[0];
    const inc = (s.match(/\b(include|a|mx|ptr|exists|redirect)\b/g) || []).length;
    if (all === "-all") add(1, "SPF ustawiony prawidłowo", code(s));
    else if (all === "~all") add(1, "SPF ustawiony (łagodnie)", code(s) + " Końcówka ~all oznacza „podejrzane, ale przyjmij”. Razem z DMARC to wystarcza; możesz też rozważyć -all.");
    else add(3, "SPF nic nie blokuje", code(s) + " Końcówka " + (all || "brak „all”") + " pozwala wysyłać każdemu. Zmień na ~all lub -all.");
    if (inc > 8) add(2, "SPF ma dużo odwołań", "Limit to 10 odwołań DNS – przy przekroczeniu SPF przestaje działać. Usuń nieużywane wpisy include.");
    if (r.prov && !s.includes(r.prov[2].split(":")[1])) add(2, `SPF może nie obejmować ${r.prov[1]}`, `Poczta jest w ${r.prov[1]}, a w SPF nie widać wpisu ${code(r.prov[2])}. Sprawdź u dostawcy, jaki wpis jest właściwy.`);
  }

  if (r.dkFound.length) add(1, "DKIM znaleziony", "Selektor: " + r.dkFound.join(", ") + ". Wiadomości są podpisywane cyfrowo.");
  else add(2, "Nie znaleźliśmy DKIM", "Sprawdziliśmy najpopularniejsze nazwy. DKIM może istnieć pod inną nazwą – jeśli nie wiesz, włącz podpisywanie DKIM w panelu dostawcy poczty" + (r.prov ? ` (${r.prov[1]})` : "") + ".");

  let dmFix = "";
  if (!r.dmarc) { add(3, "Brak DMARC", "Serwery odbiorców nie wiedzą, co zrobić z fałszywą wiadomością z Twojej domeny – zwykle ją dostarczą. Dodaj DMARC."); dmFix = `v=DMARC1; p=none; rua=mailto:dmarc@${d}`; }
  else {
    const p = ((r.dmarc.match(/\bp=(\w+)/i) || [])[1] || "").toLowerCase();
    if (p === "reject") add(1, "DMARC: fałszywe wiadomości są odrzucane", code(r.dmarc));
    else if (p === "quarantine") add(1, "DMARC: fałszywe wiadomości trafiają do spamu", code(r.dmarc) + " Docelowo możesz ustawić p=reject.");
    else add(2, "DMARC tylko obserwuje (p=none)", code(r.dmarc) + " Fałszywe wiadomości nadal są dostarczane. Gdy upewnisz się, że Twoja prawdziwa poczta przechodzi SPF i DKIM, zmień na p=quarantine, a potem p=reject.");
  }
  add(1, r.dnssec ? "DNSSEC włączony" : "DNSSEC wyłączony", r.dnssec ? "Odpowiedzi DNS domeny są podpisane." : "Dodatkowe zabezpieczenie domeny – można je włączyć u rejestratora, zwykle jednym przełącznikiem. Nie jest obowiązkowe.");

  $("dName").textContent = d;
  const V = { 3: ["v3", "Twoja domena nie jest chroniona przed podszywaniem się – warto to poprawić."], 2: ["v2", "Podstawy są, ale ochronę da się wzmocnić."], 1: ["v1", "Domena jest dobrze zabezpieczona przed podszywaniem się."] }[worst];
  $("dVerdict").className = "verdict " + V[0]; $("dVerdict").textContent = V[1];
  F.sort((a, b) => b.lvl - a.lvl);
  $("dList").innerHTML = F.map((f) => `<li class="sev${f.lvl}"><b>${esc(f.title)}</b>${f.text.includes("<code") ? f.text : esc(f.text)}</li>`).join("");
  const fx = [];
  if (spfFix) fx.push(`<p><b>SPF</b> – rekord TXT dla domeny ${esc(d)} (nazwa: puste pole lub @):</p>${code(spfFix)}`);
  if (dmFix) fx.push(`<p><b>DMARC</b> – rekord TXT o nazwie <b>_dmarc</b>:</p>${code(dmFix)}<p class="hint">Na start p=none (tylko raporty, nic nie blokuje). Adres w rua= powinien istnieć – raporty przychodzą raz dziennie. Po 2–4 tygodniach bez problemów zmień na p=quarantine.</p>`);
  $("dFix").innerHTML = fx.length ? `<h3>Gotowe wpisy do dodania</h3>${fx.join("")}<p class="hint">Dodaj je w panelu firmy, w której masz domenę (zakładka „Strefa DNS”). Zmiana działa zwykle w ciągu kilku godzin – potem sprawdź domenę ponownie.</p>` : "";
  $("dResult").hidden = false; $("dResult").classList.add("show");
  $("dResult").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("dCheck").addEventListener("click", check);
$("dDfy").addEventListener("click", () => { $("dDfy").href = "zgloszenie.html?temat=dmarc&domena=" + encodeURIComponent($("dDomain").value.trim()) + "#sprawa"; });
$("dDomain").addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
$("dPrint").addEventListener("click", () => window.print());
const q = new URLSearchParams(location.search).get("d"); if (q) { $("dDomain").value = q; check(); }
