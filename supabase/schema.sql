-- ZyskWFirmie – lista zapisów. Wklej całość w Supabase → SQL Editor → Run.
-- Skrypt można uruchamiać wielokrotnie (idempotentny).

create table if not exists public.signups (
  id          bigint generated always as identity primary key,
  email       text not null,
  size        text,
  industry    text,
  consent_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  constraint signups_email_len check (char_length(email) between 6 and 254),
  constraint signups_email_fmt check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  constraint signups_size_chk check (size is null or size in ('1','2–9','10–49','50+')),
  constraint signups_industry_len check (industry is null or char_length(industry) <= 40)
);
create unique index if not exists signups_email_uniq on public.signups (lower(email));

-- Tabela zamknięta: RLS włączony, brak polityk, brak uprawnień dla anon/authenticated.
alter table public.signups enable row level security;
revoke all on public.signups from public, anon, authenticated;

-- Jedyne wejście z zewnątrz: zapis (bez możliwości odczytu listy).
create or replace function public.signup(p_email text, p_size text, p_industry text, p_consent boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_consent is not true then
    raise exception 'consent required';
  end if;
  insert into public.signups (email, size, industry)
  values (lower(trim(p_email)), nullif(p_size, ''), nullif(p_industry, ''))
  on conflict ((lower(email))) do nothing;  -- ponowny zapis tego samego adresu = cicho OK
end;
$$;

revoke all on function public.signup(text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.signup(text, text, text, boolean) to anon;

-- Sprzątanie po 12 miesiącach (zgodnie z polityką prywatności) – automatycznie, patrz supabase/retencja.sql.
