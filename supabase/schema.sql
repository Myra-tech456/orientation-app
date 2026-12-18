-- =====================================================================
--  ORIENTATION APP — schéma Supabase complet
--  À coller en entier dans : Supabase > SQL Editor > New query > Run
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.participants (
  id          uuid primary key default gen_random_uuid(),
  prenom      text not null check (char_length(trim(prenom)) between 1 and 60),
  code_hash   text not null unique,
  created_at  timestamptz not null default now(),
  consent_at  timestamptz
);

create table if not exists public.answers (
  participant_id    uuid not null references public.participants(id) on delete cascade,
  question_id       int  not null check (question_id between 1 and 120),
  choices           jsonb not null default '[]'::jsonb,
  scale             smallint check (scale between 1 and 5),
  dont_know         boolean not null default false,
  justification     text not null check (char_length(trim(justification)) >= 10),
  first_answered_at timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  primary key (participant_id, question_id)
);

create table if not exists public.answer_history (
  id             bigint generated always as identity primary key,
  participant_id uuid not null references public.participants(id) on delete cascade,
  question_id    int  not null,
  choices        jsonb,
  scale          smallint,
  dont_know      boolean,
  justification  text,
  answered_at    timestamptz,
  replaced_at    timestamptz not null default now()
);
create index if not exists answer_history_idx on public.answer_history (participant_id, question_id);

create table if not exists public.login_attempts (
  id         bigserial primary key,
  ip         text,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_idx on public.login_attempts (ip, created_at);

-- ---------------------------------------------------------------------
-- 2. SÉCURITÉ DES TABLES (RLS)
--    Les visiteurs (anon) n'ont AUCUN accès direct aux tables :
--    tout passe par les fonctions app_* plus bas.
-- ---------------------------------------------------------------------
alter table public.admins          enable row level security;
alter table public.participants    enable row level security;
alter table public.answers         enable row level security;
alter table public.answer_history  enable row level security;
alter table public.login_attempts  enable row level security;

revoke all on public.admins, public.participants, public.answers,
              public.answer_history, public.login_attempts from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

grant select on public.participants, public.answers, public.answer_history to authenticated;

drop policy if exists admin_read_participants on public.participants;
drop policy if exists admin_read_answers      on public.answers;
drop policy if exists admin_read_history      on public.answer_history;
create policy admin_read_participants on public.participants   for select to authenticated using (public.is_admin());
create policy admin_read_answers      on public.answers        for select to authenticated using (public.is_admin());
create policy admin_read_history      on public.answer_history for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- 3. OUTILS INTERNES (codes d'accès)
-- ---------------------------------------------------------------------
create or replace function public.normalize_code(p text)
returns text language sql immutable
as $$ select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function public.hash_code(p text)
returns text language sql immutable
set search_path = public, extensions
as $$ select encode(digest(public.normalize_code(p), 'sha256'), 'hex') $$;

create or replace function public.generate_code()
returns text language plpgsql volatile
set search_path = public, extensions
as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes    bytea := gen_random_bytes(12);
  res      text := '';
  i        int;
begin
  for i in 0..11 loop
    res := res || substr(alphabet, (get_byte(bytes, i) % length(alphabet)) + 1, 1);
  end loop;
  return substr(res, 1, 4) || '-' || substr(res, 5, 4) || '-' || substr(res, 9, 4);
end
$$;

-- Retrouve un participant à partir de son code (avec limitation des essais)
create or replace function public._participant_from_code(p_code text)
returns public.participants
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  p      public.participants;
  v_ip   text;
  fails  int;
begin
  v_ip := coalesce(
            (nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for'),
            'unknown');

  delete from public.login_attempts where created_at < now() - interval '1 day';

  select count(*) into fails
  from public.login_attempts
  where ip = v_ip and created_at > now() - interval '10 minutes';

  if fails >= 10 then
    return null;
  end if;

  select * into p from public.participants where code_hash = public.hash_code(p_code);
  if not found then
    insert into public.login_attempts (ip) values (v_ip);
    return null;
  end if;
  return p;
end
$$;

-- ---------------------------------------------------------------------
-- 4. VERROU 24 H + HISTORIQUE (trigger)
-- ---------------------------------------------------------------------
create or replace function public.answers_before_update()
returns trigger language plpgsql
as $$
begin
  -- Rien n'a changé : on ne fait rien
  if (old.choices, old.scale, old.dont_know, old.justification)
     is not distinct from (new.choices, new.scale, new.dont_know, new.justification) then
    return old;
  end if;

  if now() > old.first_answered_at + interval '24 hours' then
    raise exception 'LOCKED';
  end if;

  insert into public.answer_history
    (participant_id, question_id, choices, scale, dont_know, justification, answered_at)
  values
    (old.participant_id, old.question_id, old.choices, old.scale, old.dont_know, old.justification, old.updated_at);

  new.first_answered_at := old.first_answered_at;
  new.updated_at := now();
  return new;
end
$$;

drop trigger if exists trg_answers_before_update on public.answers;
create trigger trg_answers_before_update
  before update on public.answers
  for each row execute function public.answers_before_update();

-- ---------------------------------------------------------------------
-- 5. FONCTIONS UTILISÉES PAR L'APPLICATION (côté participant)
-- ---------------------------------------------------------------------
create or replace function public.app_login(p_code text)
returns jsonb
language plpgsql security definer
set search_path = public, extensions
as $$
declare p public.participants;
begin
  p := public._participant_from_code(p_code);
  if p.id is null then
    return jsonb_build_object('ok', false, 'error', 'INVALID_CODE');
  end if;
  return jsonb_build_object(
    'ok', true,
    'prenom', p.prenom,
    'consent', p.consent_at is not null,
    'server_now', now()
  );
end
$$;

create or replace function public.app_give_consent(p_code text)
returns jsonb
language plpgsql security definer
set search_path = public, extensions
as $$
declare p public.participants;
begin
  p := public._participant_from_code(p_code);
  if p.id is null then
    return jsonb_build_object('ok', false, 'error', 'INVALID_CODE');
  end if;
  update public.participants set consent_at = coalesce(consent_at, now()) where id = p.id;
  return jsonb_build_object('ok', true);
end
$$;

create or replace function public.app_get_answers(p_code text)
returns jsonb
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  p public.participants;
  result jsonb;
begin
  p := public._participant_from_code(p_code);
  if p.id is null then
    return jsonb_build_object('ok', false, 'error', 'INVALID_CODE');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'question_id', a.question_id,
           'choices', a.choices,
           'scale', a.scale,
           'dont_know', a.dont_know,
           'justification', a.justification,
           'first_answered_at', a.first_answered_at,
           'updated_at', a.updated_at,
           'locked_at', a.first_answered_at + interval '24 hours'
         ) order by a.question_id), '[]'::jsonb)
  into result
  from public.answers a
  where a.participant_id = p.id;

  return jsonb_build_object('ok', true, 'server_now', now(), 'answers', result);
end
$$;

create or replace function public.app_save_answer(
  p_code          text,
  p_question_id   int,
  p_choices       jsonb,
  p_scale         int,
  p_dont_know     boolean,
  p_justification text
)
returns jsonb
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  p        public.participants;
  existing public.answers;
  saved    public.answers;
  just     text := trim(coalesce(p_justification, ''));
begin
  p := public._participant_from_code(p_code);
  if p.id is null then
    return jsonb_build_object('ok', false, 'error', 'INVALID_CODE');
  end if;

  if p_question_id is null or p_question_id < 1 or p_question_id > 120 then
    return jsonb_build_object('ok', false, 'error', 'INVALID_QUESTION');
  end if;
  if char_length(just) < 10 then
    return jsonb_build_object('ok', false, 'error', 'JUSTIFICATION_REQUIRED');
  end if;
  if p_choices is null or jsonb_typeof(p_choices) <> 'array' or jsonb_array_length(p_choices) > 12 then
    return jsonb_build_object('ok', false, 'error', 'INVALID_CHOICES');
  end if;
  if coalesce(p_dont_know, false) = false
     and jsonb_array_length(p_choices) = 0 and p_scale is null then
    return jsonb_build_object('ok', false, 'error', 'ANSWER_REQUIRED');
  end if;
  if p_scale is not null and (p_scale < 1 or p_scale > 5) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_SCALE');
  end if;

  select * into existing
  from public.answers
  where participant_id = p.id and question_id = p_question_id;

  if found then
    if now() > existing.first_answered_at + interval '24 hours' then
      return jsonb_build_object('ok', false, 'error', 'LOCKED');
    end if;
    update public.answers
       set choices = p_choices,
           scale = p_scale,
           dont_know = coalesce(p_dont_know, false),
           justification = just
     where participant_id = p.id and question_id = p_question_id
     returning * into saved;
  else
    insert into public.answers (participant_id, question_id, choices, scale, dont_know, justification)
    values (p.id, p_question_id, p_choices, p_scale, coalesce(p_dont_know, false), just)
    returning * into saved;
  end if;

  return jsonb_build_object(
    'ok', true,
    'server_now', now(),
    'answer', jsonb_build_object(
      'question_id', saved.question_id,
      'choices', saved.choices,
      'scale', saved.scale,
      'dont_know', saved.dont_know,
      'justification', saved.justification,
      'first_answered_at', saved.first_answered_at,
      'updated_at', saved.updated_at,
      'locked_at', saved.first_answered_at + interval '24 hours'
    )
  );
end
$$;

create or replace function public.app_delete_my_data(p_code text)
returns jsonb
language plpgsql security definer
set search_path = public, extensions
as $$
declare p public.participants;
begin
  p := public._participant_from_code(p_code);
  if p.id is null then
    return jsonb_build_object('ok', false, 'error', 'INVALID_CODE');
  end if;
  delete from public.participants where id = p.id;
  return jsonb_build_object('ok', true);
end
$$;

-- ---------------------------------------------------------------------
-- 6. FONCTIONS RÉSERVÉES À L'ADMIN (toi)
-- ---------------------------------------------------------------------
create or replace function public.admin_create_participant(p_prenom text)
returns jsonb
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  new_code text;
  new_id   uuid;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if char_length(trim(coalesce(p_prenom, ''))) = 0 then raise exception 'PRENOM_REQUIRED'; end if;
  new_code := public.generate_code();
  insert into public.participants (prenom, code_hash)
  values (trim(p_prenom), public.hash_code(new_code))
  returning id into new_id;
  return jsonb_build_object('id', new_id, 'prenom', trim(p_prenom), 'code', new_code);
end
$$;

create or replace function public.admin_regenerate_code(p_participant_id uuid)
returns jsonb
language plpgsql security definer
set search_path = public, extensions
as $$
declare new_code text;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  new_code := public.generate_code();
  update public.participants set code_hash = public.hash_code(new_code) where id = p_participant_id;
  return jsonb_build_object('id', p_participant_id, 'code', new_code);
end
$$;

create or replace function public.admin_delete_participant(p_participant_id uuid)
returns void
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  delete from public.participants where id = p_participant_id;
end
$$;

create or replace function public.admin_progress()
returns table (
  participant_id uuid,
  prenom text,
  created_at timestamptz,
  consent_at timestamptz,
  answered_count bigint,
  last_activity timestamptz
)
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return query
    select p.id, p.prenom, p.created_at, p.consent_at,
           count(a.question_id), max(a.updated_at)
    from public.participants p
    left join public.answers a on a.participant_id = p.id
    group by p.id, p.prenom, p.created_at, p.consent_at
    order by p.created_at desc;
end
$$;

-- ---------------------------------------------------------------------
-- 7. DROITS D'EXÉCUTION
-- ---------------------------------------------------------------------
revoke execute on function public.normalize_code(text)            from public, anon, authenticated;
revoke execute on function public.hash_code(text)                 from public, anon, authenticated;
revoke execute on function public.generate_code()                 from public, anon, authenticated;
revoke execute on function public._participant_from_code(text)    from public, anon, authenticated;

revoke execute on function public.app_login(text)                 from public;
revoke execute on function public.app_give_consent(text)          from public;
revoke execute on function public.app_get_answers(text)           from public;
revoke execute on function public.app_save_answer(text, int, jsonb, int, boolean, text) from public;
revoke execute on function public.app_delete_my_data(text)        from public;
grant  execute on function public.app_login(text)                 to anon, authenticated;
grant  execute on function public.app_give_consent(text)          to anon, authenticated;
grant  execute on function public.app_get_answers(text)           to anon, authenticated;
grant  execute on function public.app_save_answer(text, int, jsonb, int, boolean, text) to anon, authenticated;
grant  execute on function public.app_delete_my_data(text)        to anon, authenticated;

revoke execute on function public.admin_create_participant(text)  from public, anon;
revoke execute on function public.admin_regenerate_code(uuid)     from public, anon;
revoke execute on function public.admin_delete_participant(uuid)  from public, anon;
revoke execute on function public.admin_progress()                from public, anon;
revoke execute on function public.is_admin()                      from public, anon;
grant  execute on function public.admin_create_participant(text)  to authenticated;
grant  execute on function public.admin_regenerate_code(uuid)     to authenticated;
grant  execute on function public.admin_delete_participant(uuid)  to authenticated;
grant  execute on function public.admin_progress()                to authenticated;
grant  execute on function public.is_admin()                      to authenticated;

-- ---------------------------------------------------------------------
-- 8. TEMPS RÉEL (pour que ta page admin se mette à jour toute seule)
-- ---------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.answers;
exception when duplicate_object then null;
end
$$;

-- ---------------------------------------------------------------------
-- 9. TON COMPTE ADMIN
--    1) Crée d'abord ton utilisateur : Supabase > Authentication > Users > Add user
--       (email + mot de passe, coche "Auto Confirm User")
--    2) Remplace l'email ci-dessous par le tien puis exécute cette ligne :
-- ---------------------------------------------------------------------
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'TON-EMAIL@exemple.com';
