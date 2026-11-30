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
