-- ZyskWFirmie – automatyczne usuwanie zapisów starszych niż 12 miesięcy (codziennie o 3:00 UTC).
-- Wklej w Supabase → SQL Editor → Run. Można uruchamiać wielokrotnie.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'zyskwfirmie-retencja-12m',
  '0 3 * * *',
  $$delete from public.signups where created_at < now() - interval '12 months'$$
);

-- Sprawdzenie: powinien być widoczny 1 wiersz z zadaniem.
select jobname, schedule, active from cron.job where jobname = 'zyskwfirmie-retencja-12m';
