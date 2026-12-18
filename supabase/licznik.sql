-- ZyskWFirmie – anonimowy licznik (bez cookies, bez IP, bez identyfikatorów osób).
-- Zlicza tylko: ile razy dziennie otwarto stronę i użyto przycisków.
-- Wklej w Supabase → SQL Editor → Run. Można uruchamiać wielokrotnie.

create table if not exists public.daily_counts (
  day   date not null default (now() at time zone 'Europe/Warsaw')::date,
  kind  text not null,
  n     integer not null default 0,
  primary key (day, kind),
  constraint daily_counts_kind_chk check (kind in ('visit','calc','send_plan','copy_plan','signup','sec_test','sec_send','example','pdf','advisor','checklist','template','backup','backup_send','transfer','binder','vote_naprawy','vote_zlecenia','vote_sprzet','vote_leasing','vote_podroze','vote_spolecznosc','calendar','trip','it_request','domain','website','car','farm','app_open','app_install','rolnik_open','rolnik_app','rolnik_install','agro_open','agro_app','agro_install'))
);
-- Aktualizacja listy zdarzeń dla istniejącej tabeli (test bezpieczeństwa M365):
alter table public.daily_counts drop constraint if exists daily_counts_kind_chk;
alter table public.daily_counts add constraint daily_counts_kind_chk
  check (kind in ('visit','calc','send_plan','copy_plan','signup','sec_test','sec_send','example','pdf','advisor','checklist','template','backup','backup_send','transfer','binder','vote_naprawy','vote_zlecenia','vote_sprzet','vote_leasing','vote_podroze','vote_spolecznosc','calendar','trip','it_request','domain','website','car','farm','app_open','app_install','rolnik_open','rolnik_app','rolnik_install','agro_open','agro_app','agro_install'));
alter table public.daily_counts enable row level security;
revoke all on public.daily_counts from public, anon, authenticated;

create or replace function public.track(p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind not in ('visit','calc','send_plan','copy_plan','signup','sec_test','sec_send','example','pdf','advisor','checklist','template','backup','backup_send','transfer','binder','vote_naprawy','vote_zlecenia','vote_sprzet','vote_leasing','vote_podroze','vote_spolecznosc','calendar','trip','it_request','domain','website','car','farm','app_open','app_install','rolnik_open','rolnik_app','rolnik_install','agro_open','agro_app','agro_install') then
    return;  -- nieznane zdarzenia ignorujemy po cichu
  end if;
  insert into public.daily_counts (day, kind, n)
  values ((now() at time zone 'Europe/Warsaw')::date, p_kind, 1)
  on conflict (day, kind) do update set n = public.daily_counts.n + 1;
end;
$$;
revoke all on function public.track(text) from public, anon, authenticated;
grant execute on function public.track(text) to anon;

-- Podgląd statystyk (uruchamiaj w SQL Editor):
-- select day,
--   sum(n) filter (where kind='visit')     as wejscia,
--   sum(n) filter (where kind='calc')      as policzyl,
--   sum(n) filter (where kind='send_plan') as wyslij_plan,
--   sum(n) filter (where kind='copy_plan') as kopiuj_plan,
--   sum(n) filter (where kind='signup')    as zapisy,
--   sum(n) filter (where kind='sec_test')  as test_m365,
--   sum(n) filter (where kind='sec_send')  as pakiet_m365,
--   sum(n) filter (where kind='advisor')   as doradca_m365,
--   sum(n) filter (where kind='checklist') as checklisty,
--   sum(n) filter (where kind='template')  as szablony
-- Rolnik/Agro (trasalive.pl): select day, kind, n from public.daily_counts where kind like 'rolnik_%' or kind like 'agro_%' order by day desc, kind;
-- Ankieta: select kind, sum(n) from public.daily_counts where kind like 'vote_%' group by kind order by 2 desc;
-- from public.daily_counts group by day order by day desc;
