-- ============================================================================
-- Hanami · migration 0002 — Importance Score (1–10) and persistent plants
-- Safe to run more than once. Run after 0001_hanami_schema.sql.
-- ============================================================================

-- ── 1. Importance Score on tasks ────────────────────────────────────────────
alter table public.tasks
  add column if not exists importance smallint not null default 5
    check (importance between 1 and 10);

comment on column public.tasks.importance is
  'Importance 1–10. 1–3 grows grass, 4–6 a pine, 7–9 a cherry blossom, 10 the mythical tree.';

-- ── 2. Forest records carry the score and the plant family ──────────────────
alter table public.trees
  add column if not exists plant_kind text not null default 'blossom'
    check (plant_kind in ('grass', 'pine', 'blossom', 'mythical'));

alter table public.trees
  add column if not exists importance smallint not null default 5
    check (importance between 1 and 10);

-- Backfill anything planted before this migration from the task it belongs to.
update public.trees t
   set importance = coalesce((select k.importance from public.tasks k where k.id = t.task_id), 5)
 where t.importance = 5;

update public.trees
   set plant_kind = case
         when importance >= 10 then 'mythical'
         when importance >= 7 then 'blossom'
         when importance >= 4 then 'pine'
         else 'grass'
       end
 where plant_kind = 'blossom'
   and importance <> 5;

create index if not exists trees_user_kind_idx on public.trees (user_id, plant_kind);

-- ── 3. Completion plants exactly one score-based entry ──────────────────────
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
  v_importance smallint;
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

  select importance into v_importance
    from public.tasks where id = p_task_id and user_id = v_user;

  insert into public.task_completion_events (user_id, task_id, completed_at)
  values (v_user, p_task_id, p_completed_at)
  on conflict (task_id, completed_at) do nothing;

  -- A task owns at most one plant. Re-completing a reopened task reuses the
  -- existing row, so history is preserved and nothing is planted twice.
  insert into public.trees
    (id, user_id, task_id, title, tree_type, plant_kind, importance,
     planted_at, position_x, position_y, scale, seed)
  values (
    coalesce(nullif(p_tree->>'id', '')::uuid, gen_random_uuid()),
    v_user,
    p_task_id,
    coalesce(p_tree->>'title', ''),
    coalesce(nullif(p_tree->>'variant', ''), 'blossom'),
    coalesce(nullif(p_tree->>'kind', ''),
             case when v_importance >= 10 then 'mythical'
                  when v_importance >= 7 then 'blossom'
                  when v_importance >= 4 then 'pine'
                  else 'grass' end),
    coalesce((p_tree->>'importance')::smallint, v_importance, 5),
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

-- ── 4. Reopening preserves the plant and its completion history ─────────────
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

  -- The tree is intentionally kept: it records that the work was once done.
  -- `trees_task_unique` means completing the task again cannot add a second.
end;
$$;

-- ── 5. Restores keep the score and plant family ─────────────────────────────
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

  delete from public.tasks where user_id = v_user;
  delete from public.categories where user_id = v_user;
  delete from public.forest_milestones where user_id = v_user;

  insert into public.categories (id, user_id, name, color, icon, is_custom, sort_order)
  select
    (c->>'id')::uuid, v_user,
    coalesce(nullif(c->>'name', ''), 'Untitled'),
    coalesce(nullif(c->>'color', ''), '#e9a3b6'),
    coalesce(nullif(c->>'icon', ''), 'Sparkles'),
    coalesce((c->>'custom')::boolean, false),
    (ord - 1)::int
  from jsonb_array_elements(coalesce(p_data->'categories', '[]'::jsonb))
       with ordinality as t(c, ord);

  insert into public.tasks (
    id, user_id, category_id, title, description, effort, time_need, difficulty,
    priority, importance, deadline, original_deadline, completed, completed_at,
    postponed_count, created_at
  )
  select
    (t->>'id')::uuid, v_user,
    nullif(t->>'categoryId', '')::uuid,
    coalesce(nullif(t->>'title', ''), 'Untitled task'),
    coalesce(t->>'description', ''),
    coalesce(nullif(t->>'effort', ''), 'medium'),
    coalesce(nullif(t->>'time', ''), 'medium'),
    coalesce(nullif(t->>'difficulty', ''), 'moderate'),
    coalesce(nullif(t->>'priority', ''), 'medium'),
    coalesce(nullif(t->>'importance', '')::smallint, 5),
    nullif(t->>'deadline', '')::timestamptz,
    nullif(t->>'originalDeadline', '')::timestamptz,
    coalesce((t->>'completed')::boolean, false),
    nullif(t->>'completedAt', '')::timestamptz,
    coalesce((t->>'postponed')::int, 0),
    coalesce(nullif(t->>'createdAt', '')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t;

  insert into public.task_reminders (id, user_id, task_id, remind_at, enabled, note, fired_at)
  select
    coalesce(nullif(r->>'id', '')::uuid, gen_random_uuid()), v_user,
    (t->>'id')::uuid, (r->>'at')::timestamptz,
    coalesce((r->>'enabled')::boolean, true),
    nullif(r->>'note', ''),
    nullif(r->>'firedAt', '')::timestamptz
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t
  cross join lateral jsonb_array_elements(coalesce(t->'reminders', '[]'::jsonb)) as r;

  insert into public.task_notes (id, user_id, task_id, body, kind, created_at)
  select
    coalesce(nullif(n->>'id', '')::uuid, gen_random_uuid()), v_user,
    (t->>'id')::uuid, coalesce(n->>'text', ''),
    coalesce(nullif(n->>'kind', ''), 'comment'),
    coalesce(nullif(n->>'createdAt', '')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t
  cross join lateral jsonb_array_elements(coalesce(t->'notes', '[]'::jsonb)) as n;

  insert into public.deadline_changes (id, user_id, task_id, from_deadline, to_deadline, reason, changed_at)
  select
    coalesce(nullif(h->>'id', '')::uuid, gen_random_uuid()), v_user,
    (t->>'id')::uuid,
    nullif(h->>'from', '')::timestamptz,
    (h->>'to')::timestamptz,
    coalesce(h->>'reason', ''),
    coalesce(nullif(h->>'at', '')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_data->'tasks', '[]'::jsonb)) as t
  cross join lateral jsonb_array_elements(coalesce(t->'history', '[]'::jsonb)) as h;

  insert into public.trees
    (id, user_id, task_id, title, tree_type, plant_kind, importance,
     planted_at, position_x, position_y, scale, seed)
  select
    coalesce(nullif(tr->>'id', '')::uuid, gen_random_uuid()), v_user,
    (tr->>'taskId')::uuid,
    coalesce(tr->>'title', ''),
    coalesce(nullif(tr->>'variant', ''), 'blossom'),
    coalesce(nullif(tr->>'kind', ''), 'blossom'),
    coalesce(nullif(tr->>'importance', '')::smallint, 5),
    coalesce(nullif(tr->>'completedAt', '')::timestamptz, now()),
    coalesce((tr->>'x')::double precision, 50),
    coalesce((tr->>'y')::double precision, 70),
    coalesce((tr->>'scale')::double precision, 1),
    coalesce((tr->>'seed')::double precision, 0.5)
  from jsonb_array_elements(coalesce(p_data->'trees', '[]'::jsonb)) as tr
  on conflict (task_id) do nothing;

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
      notifications_enabled = excluded.notifications_enabled,
      updated_at = now();
  end if;
end;
$$;
