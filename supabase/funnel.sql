-- ============================================================================
-- Funnel d'uso di Taskly: da incollare nel SQL Editor di Supabase.
-- Sola lettura, nessuna tabella nuova: usa i dati che l'app salva già.
--
--   registrazione  = profiles.created_at (trigger su auth.users)
--   prima pagina   = l'onboarding crea 1 pagina, quindi "ha creato una pagina
--                    sua" = almeno 2 pagine non-template
--   ritorno        = ha salvato una pagina almeno 1 giorno / 7 giorni dopo la
--                    registrazione (pages.updated_at viene aggiornato a ogni
--                    salvataggio)
--   visite         = tabella analytics (pageview per percorso, non visitatori
--                    unici: non salviamo identificativi)
-- ============================================================================

-- 1) Funnel per settimana di registrazione (ultime 12 settimane)
with users as (
  select id, created_at
  from public.profiles
  where created_at >= now() - interval '12 weeks'
),
per_user as (
  select
    u.id,
    date_trunc('week', u.created_at)::date as settimana,
    count(p.id) filter (where not p.is_template)            as pagine,
    max(p.updated_at)                                        as ultimo_salvataggio,
    u.created_at
  from users u
  left join public.pages p on p.user_id = u.id
  group by u.id, u.created_at
)
select
  settimana,
  count(*)                                                           as registrati,
  count(*) filter (where pagine >= 1)                                as onboarding_completato,
  count(*) filter (where pagine >= 2)                                as pagina_creata,
  count(*) filter (where ultimo_salvataggio >= created_at + interval '1 day')  as tornati_dopo_1g,
  count(*) filter (where ultimo_salvataggio >= created_at + interval '7 days') as tornati_dopo_7g,
  round(100.0 * count(*) filter (where pagine >= 2) / nullif(count(*), 0), 1)   as "% pagina",
  round(100.0 * count(*) filter (where ultimo_salvataggio >= created_at + interval '7 days')
        / nullif(count(*), 0), 1)                                                as "% ritorno 7g"
from per_user
group by settimana
order by settimana desc;

-- 2) Visite delle pagine pubbliche (ultimi 30 giorni): landing -> registrazione
select
  date_trunc('day', ts)::date as giorno,
  count(*) filter (where url = '/')         as landing,
  count(*) filter (where url = '/register') as pagina_registrazione,
  count(*) filter (where url = '/login')    as pagina_login,
  count(*) filter (where url like '/dashboard%') as dashboard
from public.analytics
where name = 'pageview' and ts >= now() - interval '30 days'
group by giorno
order by giorno desc;

-- 3) Errori JavaScript più frequenti (ultimi 7 giorni)
select payload->>'message' as errore, url, count(*) as volte, max(ts) as ultimo
from public.analytics
where name = 'error' and ts >= now() - interval '7 days'
group by 1, 2
order by volte desc
limit 20;
