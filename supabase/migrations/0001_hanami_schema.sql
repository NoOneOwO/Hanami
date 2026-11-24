-- ============================================================================
-- Hanami · Supabase / PostgreSQL schema
-- Run this once in your Supabase project: Dashboard → SQL Editor → New query.
-- It is safe to run again: tables are created only when missing, policies and
-- functions are replaced.
-- ============================================================================

create extension if not exists pgcrypto;

-- ── updated_at helper ───────────────────────────────────────────────────────
create or replace function public.hanami_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── 1. Users & preferences ──────────────────────────────────────────────────
create table if not exists public.profiles (
  id                    uuid primary key references auth.users (id) on delete cascade,
  display_name          text not null default '',
  accent                text not null default 'blossom'
                          check (accent in ('blossom', 'sage', 'rose', 'peach', 'lavender')),
  reduced_motion        boolean not null default false,
  particles_enabled     boolean not null default true,
  notifications_enabled boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- ── 2. Categories ───────────────────────────────────────────────────────────
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null check (length(trim(name)) > 0),
  color      text not null default '#e9a3b6',
  icon       text not null default 'Sparkles',
  is_custom  boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_id_user_key unique (id, user_id)
);

create index if not exists categories_user_idx on public.categories (user_id, sort_order);

-- ── 3. Tasks ────────────────────────────────────────────────────────────────
create table if not exists public.tasks (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  category_id       uuid,
  title             text not null check (length(trim(title)) > 0),
  description       text not null default '',
  effort            text not null default 'medium' check (effort in ('low', 'medium', 'high')),
  time_need         text not null default 'medium' check (time_need in ('short', 'medium', 'long')),
  difficulty        text not null default 'moderate'
                      check (difficulty in ('easy', 'moderate', 'difficult')),
  priority          text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  deadline          timestamptz,
  original_deadline timestamptz,
  completed         boolean not null default false,
  completed_at      timestamptz,
  postponed_count   integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint tasks_category_fk
    foreign key (category_id, user_id) references public.categories (id, user_id)
    on delete restrict
);

create index if not exists tasks_user_idx on public.tasks (user_id, created_at desc);
create index if not exists tasks_user_completed_idx on public.tasks (user_id, completed, completed_at);
create index if not exists tasks_category_idx on public.tasks (category_id);

-- ── 4. Reminders & alarms ───────────────────────────────────────────────────
create table if not exists public.task_reminders (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  task_id    uuid not null references public.tasks (id) on delete cascade,
  remind_at  timestamptz not null,
  enabled    boolean not null default true,
  note       text,
  fired_at   timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reminders_task_idx on public.task_reminders (task_id);
create index if not exists reminders_user_due_idx on public.task_reminders (user_id, enabled, remind_at);

-- ── 5. Completion history ───────────────────────────────────────────────────
-- One row per completion event. `unique (task_id, completed_at)` makes the
-- "complete task" RPC idempotent, so a retried request can never create a
-- second completion or a duplicate tree.
create table if not exists public.task_completion_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  task_id      uuid not null references public.tasks (id) on delete cascade,
  completed_at timestamptz not null,
  reopened_at  timestamptz,
  source       text not null default 'manual',
  created_at   timestamptz not null default now(),
  constraint completion_event_unique unique (task_id, completed_at)
);

create index if not exists completion_user_idx
  on public.task_completion_events (user_id, completed_at desc);

-- ── 6. Comments & notes ─────────────────────────────────────────────────────
create table if not exists public.task_notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  task_id    uuid not null references public.tasks (id) on delete cascade,
  body       text not null,
  kind       text not null default 'comment' check (kind in ('comment', 'postpone')),
  created_at timestamptz not null default now()
);

create index if not exists notes_task_idx on public.task_notes (task_id, created_at);

-- ── 7. Original & revised deadlines ─────────────────────────────────────────
create table if not exists public.deadline_changes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  task_id       uuid not null references public.tasks (id) on delete cascade,
  from_deadline timestamptz,
  to_deadline   timestamptz not null,
  reason        text not null default '',
  changed_at    timestamptz not null default now()
);

create index if not exists deadline_changes_task_idx
  on public.deadline_changes (task_id, changed_at);

-- ── 8. Forest ───────────────────────────────────────────────────────────────
create table if not exists public.trees (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  task_id      uuid not null references public.tasks (id) on delete cascade,
  title        text not null default '',
  tree_type    text not null default 'round',
  planted_at   timestamptz not null default now(),
  growth_stage text not null default 'sapling'
                 check (growth_stage in ('sapling', 'young', 'mature', 'elder')),
  position_x   double precision not null default 50,
  position_y   double precision not null default 70,
  scale        double precision not null default 1,
  seed         double precision not null default 0.5,
  milestones   jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now(),
  -- one tree per completed task: a replayed completion cannot plant twice
  constraint trees_task_unique unique (task_id)
);

create index if not exists trees_user_idx on public.trees (user_id, planted_at);

create table if not exists public.forest_milestones (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  key         text not null,
  tree_count  integer not null default 0,
  unlocked_at timestamptz not null default now(),
  constraint forest_milestone_unique unique (user_id, key)
);

-- ── 9. Productivity analytics ───────────────────────────────────────────────
-- Derived directly from saved completion records, so the numbers can never
-- drift from the real data.
create or replace view public.productivity_daily
with (security_invoker = on) as
select
  e.user_id,
  (e.completed_at at time zone 'UTC')::date as day,
  count(*)::int as completed_count
from public.task_completion_events e
where e.reopened_at is null
group by e.user_id, (e.completed_at at time zone 'UTC')::date;

-- ── updated_at triggers ─────────────────────────────────────────────────────
drop trigger if exists categories_touch on public.categories;
create trigger categories_touch before update on public.categories
  for each row execute function public.hanami_touch_updated_at();

drop trigger if exists tasks_touch on public.tasks;
create trigger tasks_touch before update on public.tasks
  for each row execute function public.hanami_touch_updated_at();

drop trigger if exists reminders_touch on public.task_reminders;
create trigger reminders_touch before update on public.task_reminders
  for each row execute function public.hanami_touch_updated_at();

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.hanami_touch_updated_at();

-- ── Row Level Security ──────────────────────────────────────────────────────
alter table public.profiles               enable row level security;
alter table public.categories             enable row level security;
alter table public.tasks                  enable row level security;
alter table public.task_reminders         enable row level security;
alter table public.task_completion_events enable row level security;
alter table public.task_notes             enable row level security;
alter table public.deadline_changes       enable row level security;
alter table public.trees                   enable row level security;
alter table public.forest_milestones       enable row level security;

-- profiles: keyed by the user's own id
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using ((select auth.uid()) = id);
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert with check ((select auth.uid()) = id);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles
  for delete using ((select auth.uid()) = id);

-- every other table: rows belong to user_id
do $$
declare
  t text;
begin
  foreach t in array array[
    'categories', 'tasks', 'task_reminders', 'task_completion_events',
    'task_notes', 'deadline_changes', 'trees', 'forest_milestones'
  ]
  loop
    execute format('drop policy if exists %I_select on public.%I', t, t);
    execute format(
      'create policy %I_select on public.%I for select using ((select auth.uid()) = user_id)',
      t, t);
    execute format('drop policy if exists %I_insert on public.%I', t, t);
    execute format(
      'create policy %I_insert on public.%I for insert with check ((select auth.uid()) = user_id)',
      t, t);
    execute format('drop policy if exists %I_update on public.%I', t, t);
    execute format(
      'create policy %I_update on public.%I for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t, t);
    execute format('drop policy if exists %I_delete on public.%I', t, t);
    execute format(
      'create policy %I_delete on public.%I for delete using ((select auth.uid()) = user_id)',
      t, t);
  end loop;
end;
$$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.categories, public.tasks, public.task_reminders,
  public.task_completion_events, public.task_notes, public.deadline_changes,
  public.trees, public.forest_milestones
  to authenticated;
grant select on public.productivity_daily to authenticated;

-- ── Completion transaction ──────────────────────────────────────────────────
-- Sets the task complete, records exactly one completion event, plants exactly
-- one tree and unlocks milestones, all in a single transaction. The client
-- supplies the tree's visual identity so the optimistic UI and the stored row
-- agree, while position/growth/milestones are decided by the database.
create or replace function public.complete_task(
  p_task_id      uuid,
  p_completed_at timestamptz,
  p_tree         jsonb
)
returns public.trees
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_user  uuid := auth.uid();
  v_tree  public.trees;
  v_count integer;
  v_stage text;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  update public.tasks
     set completed = true, completed_at = p_completed_at
   where id = p_task_id and user_id = v_user;

  if not found then
    raise exception 'task not found' using errcode = 'P0002';
  end if;

  insert into public.task_completion_events (user_id, task_id, completed_at)
  values (v_user, p_task_id, p_completed_at)
  on conflict (task_id, completed_at) do nothing;

  insert into public.trees
    (id, user_id, task_id, title, tree_type, planted_at, position_x, position_y, scale, seed)
  values (
    coalesce(nullif(p_tree->>'id', '')::uuid, gen_random_uuid()),
    v_user,
    p_task_id,
    coalesce(p_tree->>'title', ''),
    coalesce(nullif(p_tree->>'variant', ''), 'round'),
    p_completed_at,
    coalesce((p_tree->>'x')::double precision, 50),
    coalesce((p_tree->>'y')::double precision, 70),
    coalesce((p_tree->>'scale')::double precision, 1),
    coalesce((p_tree->>'seed')::double precision, 0.5)
  )
  on conflict (task_id) do nothing;

  select * into v_tree from public.trees
   where task_id = p_task_id and user_id = v_user;

  select count(*) into v_count from public.trees where user_id = v_user;

  v_stage := case
    when v_count >= 50 then 'elder'
    when v_count >= 20 then 'mature'
    when v_count >= 5  then 'young'
    else 'sapling'
  end;

  insert into public.forest_milestones (user_id, key, tree_count)
  select v_user, m.key, v_count
    from (values ('seed', 1), ('grove', 5), ('bloom', 10),
                 ('wood', 20), ('sanctuary', 35), ('legend', 60)) as m(key, min_trees)
   where v_count >= m.min_trees
  on conflict (user_id, key) do nothing;

  update public.trees
     set growth_stage = v_stage,
         milestones = (
           select coalesce(jsonb_agg(key order by key), '[]'::jsonb)
             from public.forest_milestones
            where user_id = v_user
         )
   where id = v_tree.id
  returning * into v_tree;

  return v_tree;
end;
$$;

-- ── Reopen transaction ──────────────────────────────────────────────────────
create or replace function public.reopen_task(p_task_id uuid)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  update public.tasks
     set completed = false, completed_at = null
   where id = p_task_id and user_id = v_user;

  update public.task_completion_events
     set reopened_at = now()
   where task_id = p_task_id and user_id = v_user and reopened_at is null;

  delete from public.trees
   where task_id = p_task_id and user_id = v_user;
end;
$$;

-- ── Category deletion with reassignment ─────────────────────────────────────
create or replace function public.delete_category(p_category_id uuid, p_fallback_id uuid)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_fallback_id is null then
    raise exception 'a fallback category is required' using errcode = '22023';
  end if;

  update public.tasks
     set category_id = p_fallback_id
   where user_id = v_user and category_id = p_category_id;

  delete from public.categories
   where id = p_category_id and user_id = v_user;
end;
$$;

-- ── Whole-workspace restore (backup import / legacy migration) ──────────────
-- Runs in one transaction: either the entire restore lands or nothing does.
create or replace function public.import_workspace(p_data jsonb)
returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_count integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  -- tasks cascade to reminders, notes, deadline changes, trees and events
  delete from public.tasks where user_id = v_user;
  delete from public.categories where user_id = v_user;
  delete from public.forest_milestones where user_id = v_user;

  insert into public.categories (id, user_id, name, color, icon, is_custom, sort_order)
  select
    (c->>'id')::uuid,
    v_user,
    coalesce(nullif(c->>'name', ''), 'Untitled'),
    coalesce(nullif(c->>'color', ''), '#e9a3b6'),
    coalesce(nullif(c->>'icon', ''), 'Sparkles'),
    coalesce((c->>'custom')::boolean, false),
    (ord - 1)::int
  from jsonb_array_elements(coalesce(p_data->'categories', '[]'::jsonb))
       with ordinality as t(c, ord);

  insert into public.tasks (
    id, user_id, category_id, title, description, effort, time_need, difficulty,
    priority, deadline, original_deadline, completed, completed_at, postponed_count,
    created_at
  )
  select
    (t->>'id')::uuid,
    v_user,
    nullif(t->>'categoryId', '')::uuid,
    coalesce(nullif(t->>'title', ''), 'Untitled task'),
    coalesce(t->>'description', ''),
    coalesce(nullif(t->>'effort', ''), 'medium'),
    coalesce(nullif(t->>'time', ''), 'medium'),
    coalesce(nullif(t->>'difficulty', ''), 'moderate'),
    coalesce(nullif(t->>'priority', ''), 'medium'),
    nullif(t->>'deadline', '')::timestamptz,
    nullif(t->>'originalDeadline', '')::timestamptz,
    coalesce((t->>'completed')::boolean, false),
    nullif(t->>'completedAt', '')::timestamptz,
    coalesce((t->>'postponed')::int, 0),
    coalesce(nullif(t->>'createdAt', '')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t;

  insert into public.task_reminders (id, user_id, task_id, remind_at, enabled, note, fired_at)
  select
    coalesce(nullif(r->>'id', '')::uuid, gen_random_uuid()),
    v_user,
    (t->>'id')::uuid,
    (r->>'at')::timestamptz,
    coalesce((r->>'enabled')::boolean, true),
    nullif(r->>'note', ''),
    nullif(r->>'firedAt', '')::timestamptz
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t
  cross join lateral jsonb_array_elements(coalesce(t->'reminders', '[]'::jsonb)) as r;

  insert into public.task_notes (id, user_id, task_id, body, kind, created_at)
  select
    coalesce(nullif(n->>'id', '')::uuid, gen_random_uuid()),
    v_user,
    (t->>'id')::uuid,
    coalesce(n->>'text', ''),
    coalesce(nullif(n->>'kind', ''), 'comment'),
    coalesce(nullif(n->>'createdAt', '')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t
  cross join lateral jsonb_array_elements(coalesce(t->'notes', '[]'::jsonb)) as n;

  insert into public.deadline_changes (id, user_id, task_id, from_deadline, to_deadline, reason, changed_at)
  select
    coalesce(nullif(h->>'id', '')::uuid, gen_random_uuid()),
    v_user,
    (t->>'id')::uuid,
    nullif(h->>'from', '')::timestamptz,
    (h->>'to')::timestamptz,
    coalesce(h->>'reason', ''),
    coalesce(nullif(h->>'at', '')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t
  cross join lateral jsonb_array_elements(coalesce(t->'history', '[]'::jsonb)) as h;

  insert into public.trees
    (id, user_id, task_id, title, tree_type, planted_at, position_x, position_y, scale, seed)
  select
    coalesce(nullif(tr->>'id', '')::uuid, gen_random_uuid()),
    v_user,
    (tr->>'taskId')::uuid,
    coalesce(tr->>'title', ''),
    coalesce(nullif(tr->>'variant', ''), 'round'),
    coalesce(nullif(tr->>'completedAt', '')::timestamptz, now()),
    coalesce((tr->>'x')::double precision, 50),
    coalesce((tr->>'y')::double precision, 70),
    coalesce((tr->>'scale')::double precision, 1),
    coalesce((tr->>'seed')::double precision, 0.5)
  from jsonb_array_elements(coalesce(p_data->'trees', '[]'::jsonb)) as tr;

  insert into public.task_completion_events (user_id, task_id, completed_at)
  select v_user, t.id, t.completed_at
    from public.tasks t
   where t.user_id = v_user and t.completed = true and t.completed_at is not null
  on conflict (task_id, completed_at) do nothing;

  select count(*) into v_count from public.trees where user_id = v_user;

  insert into public.forest_milestones (user_id, key, tree_count)
  select v_user, m.key, v_count
    from (values ('seed', 1), ('grove', 5), ('bloom', 10),
                 ('wood', 20), ('sanctuary', 35), ('legend', 60)) as m(key, min_trees)
   where v_count >= m.min_trees
  on conflict (user_id, key) do nothing;

  update public.trees t
     set growth_stage = case
           when v_count >= 50 then 'elder'
           when v_count >= 20 then 'mature'
           when v_count >= 5  then 'young'
           else 'sapling'
         end,
         milestones = (
           select coalesce(jsonb_agg(key order by key), '[]'::jsonb)
             from public.forest_milestones where user_id = v_user
         )
   where t.user_id = v_user;

  -- preferences travel with a restored backup; present keys only
  if p_data ? 'settings' then
    insert into public.profiles
      (id, display_name, accent, reduced_motion, particles_enabled, notifications_enabled)
    values (
      v_user,
      coalesce(p_data->'settings'->>'name', ''),
      coalesce(nullif(p_data->'settings'->>'accent', ''), 'blossom'),
      coalesce((p_data->'settings'->>'reducedMotion')::boolean, false),
      coalesce((p_data->'settings'->>'particles')::boolean, true),
      coalesce((p_data->'settings'->>'notificationsEnabled')::boolean, false)
    )
    on conflict (id) do update set
      display_name = excluded.display_name,
      accent = excluded.accent,
      reduced_motion = excluded.reduced_motion,
      particles_enabled = excluded.particles_enabled,
      notifications_enabled = excluded.notifications_enabled;
  end if;
end;
$$;

-- ── Function permissions ────────────────────────────────────────────────────
revoke all on function public.complete_task(uuid, timestamptz, jsonb) from public;
revoke all on function public.reopen_task(uuid) from public;
revoke all on function public.delete_category(uuid, uuid) from public;
revoke all on function public.import_workspace(jsonb) from public;

grant execute on function public.complete_task(uuid, timestamptz, jsonb) to authenticated;
grant execute on function public.reopen_task(uuid) to authenticated;
grant execute on function public.delete_category(uuid, uuid) to authenticated;
grant execute on function public.import_workspace(jsonb) to authenticated;
