-- M3：點餐單、點餐、做菜紀錄（SPEC §3、§4、§5.6–5.9）

-- profiles：所有登入者都能讀（用餐者要看到「媽媽也點了」；2026-10-16 確認放寬）
drop policy "profiles: read own or chef reads all" on public.profiles;

create policy "profiles: authenticated read all"
  on public.profiles for select
  to authenticated
  using (true);

-- 點餐 -----------------------------------------------------------
create table public.order_sessions (
  id            uuid primary key default gen_random_uuid(),
  opened_by     uuid not null references public.profiles,
  opened_at     timestamptz not null default now(),
  closed_at     timestamptz,
  final_menu    uuid[],       -- 廚師確認後的最終菜單；null＝尚未確認，或被新單強制結束
  mode          text not null default 'pick' check (mode in ('pick','fixed')),
  menu_snapshot jsonb not null -- [{recipe_id, name, description, category, short, uses_expiring, chef_pick}]
);
-- 同一時間只能有一張進行中的單
create unique index one_open_session on public.order_sessions ((true)) where closed_at is null;
create index on public.order_sessions (opened_at desc);

create table public.order_items (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.order_sessions on delete cascade,
  diner_id   uuid not null references public.profiles,
  recipe_id  uuid not null,       -- 不設 FK：名稱在 snapshot
  created_at timestamptz not null default now(),
  unique (session_id, diner_id, recipe_id)
);
create index on public.order_items (diner_id);

-- 做菜紀錄（扣庫存的稽核紀錄；不是訂單狀態）
create table public.cook_logs (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid references public.order_sessions,
  recipe_id  uuid not null,
  cooked_at  timestamptz not null default now(),
  deductions jsonb not null       -- [{inventory_item_id, ingredient_name, amount}]
);
create index on public.cook_logs (session_id);

-- RLS ------------------------------------------------------------
alter table public.order_sessions enable row level security;
alter table public.order_items enable row level security;
alter table public.cook_logs enable row level security;

-- order_sessions：chef 讀寫；diner 只讀
create policy "order_sessions: authenticated read"
  on public.order_sessions for select
  to authenticated
  using (true);

create policy "order_sessions: chef full access"
  on public.order_sessions for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

-- order_items：chef 讀寫
create policy "order_items: chef full access"
  on public.order_items for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

-- diner 讀：進行中單的全部，加上自己點過的（單結束後要顯示「這次沒做」；2026-10-16 確認）
create policy "order_items: diner reads open session and own"
  on public.order_items for select
  to authenticated
  using (
    diner_id = (select auth.uid())
    or exists (
      select 1 from public.order_sessions s
      where s.id = session_id and s.closed_at is null
    )
  );

-- diner 新增／刪除自己的：單未結束，且該菜在快照內、不是廚師選的菜（chef_pick 不為 true）
create policy "order_items: diner inserts own"
  on public.order_items for insert
  to authenticated
  with check (
    diner_id = (select auth.uid())
    and not (select public.is_chef())
    and exists (
      select 1 from public.order_sessions s
      where s.id = session_id
        and s.closed_at is null
        and s.menu_snapshot @> jsonb_build_array(jsonb_build_object('recipe_id', recipe_id, 'chef_pick', false))
    )
  );

create policy "order_items: diner deletes own"
  on public.order_items for delete
  to authenticated
  using (
    diner_id = (select auth.uid())
    and not (select public.is_chef())
    and exists (
      select 1 from public.order_sessions s
      where s.id = session_id
        and s.closed_at is null
        and s.menu_snapshot @> jsonb_build_array(jsonb_build_object('recipe_id', recipe_id, 'chef_pick', false))
    )
  );

-- cook_logs：chef 讀寫；diner 無
create policy "cook_logs: chef full access"
  on public.cook_logs for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

-- 資料表權限（託管專案不會自動授權；哪幾筆能讀寫仍由 RLS 決定）
grant select, insert, update, delete on public.order_sessions to authenticated;
grant select, insert, delete on public.order_items to authenticated;
grant select, insert, update, delete on public.cook_logs to authenticated;

grant select, insert, update, delete on public.order_sessions to service_role;
grant select, insert, update, delete on public.order_items to service_role;
grant select, insert, update, delete on public.cook_logs to service_role;

-- Realtime（SPEC §3；feedbacks、ratings 在 M4 加入）
alter publication supabase_realtime add table public.order_sessions, public.order_items;

-- 開單：關閉所有進行中的單 → 建立新單，在同一個交易內（只給 Edge Function open-order 用） -----
create function public.open_order(p_opened_by uuid, p_mode text, p_menu jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if jsonb_typeof(p_menu) <> 'array' or jsonb_array_length(p_menu) = 0 then
    raise exception 'menu must be a non-empty array' using errcode = '22023';
  end if;
  if p_mode = 'fixed' and not p_menu @> '[{"chef_pick": true}]'::jsonb then
    raise exception 'fixed mode needs at least one chef_pick' using errcode = '22023';
  end if;
  if p_mode = 'pick' and p_menu @> '[{"chef_pick": true}]'::jsonb then
    raise exception 'pick mode must not have chef_pick' using errcode = '22023';
  end if;

  -- 被新單強制結束的舊單：final_menu 維持 null
  update public.order_sessions set closed_at = now() where closed_at is null;

  insert into public.order_sessions (opened_by, mode, menu_snapshot)
  values (p_opened_by, p_mode, p_menu)
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.open_order(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.open_order(uuid, text, jsonb) to service_role;

-- 確認今日菜單（SPEC §5.8、D16）：驗證 chef → 單未結束 → 都在候選菜內 → 寫入 final_menu 並結束點餐 -----
create function public.confirm_menu(p_session uuid, p_recipe_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_session public.order_sessions%rowtype;
begin
  if not public.is_chef() then
    raise exception 'only chef can confirm the menu' using errcode = '42501';
  end if;

  select * into v_session from public.order_sessions where id = p_session for update;
  if not found then
    raise exception 'session not found' using errcode = 'P0002';
  end if;
  if v_session.closed_at is not null then
    raise exception 'session already closed' using errcode = '55000';
  end if;
  if coalesce(cardinality(p_recipe_ids), 0) = 0 then
    raise exception 'pick at least one recipe' using errcode = '22023';
  end if;

  -- 候選菜＝廚師主菜單（chef_pick）∪ 至少一人點的菜
  if exists (
    select 1 from unnest(p_recipe_ids) as r(id)
    where r.id not in (
      select (m ->> 'recipe_id')::uuid
      from jsonb_array_elements(v_session.menu_snapshot) as m
      where (m ->> 'chef_pick')::boolean
      union
      select oi.recipe_id from public.order_items oi where oi.session_id = p_session
    )
  ) then
    raise exception 'recipe is not a candidate' using errcode = '22023';
  end if;

  update public.order_sessions
  set final_menu = (select array_agg(distinct r.id) from unnest(p_recipe_ids) as r(id)),
      closed_at = now()
  where id = p_session;
end;
$$;

revoke execute on function public.confirm_menu(uuid, uuid[]) from public, anon;
grant execute on function public.confirm_menu(uuid, uuid[]) to authenticated, service_role;

-- 做好了 → 確認扣除（SPEC §5.9）：驗證 chef → 是最終菜單的菜 → 扣庫存（不為負，歸零刪除）→ 寫 cook_logs -----
-- p_deductions: [{inventory_item_id, amount}]；amount 為 0 的略過；同一批次重複出現時合併
create function public.confirm_cook(p_session uuid, p_recipe uuid, p_deductions jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_session public.order_sessions%rowtype;
  v_line record;
  v_item record;
  v_amount numeric;
  v_log jsonb := '[]'::jsonb;
  v_id uuid;
begin
  if not public.is_chef() then
    raise exception 'only chef can confirm cooking' using errcode = '42501';
  end if;

  select * into v_session from public.order_sessions where id = p_session for update;
  if not found then
    raise exception 'session not found' using errcode = 'P0002';
  end if;
  if v_session.final_menu is null or not (p_recipe = any (v_session.final_menu)) then
    raise exception 'recipe is not on the final menu' using errcode = '55000';
  end if;
  if exists (select 1 from public.cook_logs where session_id = p_session and recipe_id = p_recipe) then
    raise exception 'recipe already cooked' using errcode = '55000';
  end if;
  if jsonb_typeof(coalesce(p_deductions, '[]'::jsonb)) <> 'array' then
    raise exception 'deductions must be an array' using errcode = '22023';
  end if;

  for v_line in
    select d.inventory_item_id, sum(d.amount) as amount
    from jsonb_to_recordset(coalesce(p_deductions, '[]'::jsonb)) as d(inventory_item_id uuid, amount numeric)
    group by d.inventory_item_id
  loop
    if v_line.inventory_item_id is null or v_line.amount is null or v_line.amount < 0 then
      raise exception 'invalid deduction' using errcode = '22023';
    end if;
    continue when v_line.amount = 0;

    -- 只能扣這道菜的主要食材（調味料不扣）
    select ii.id, ii.quantity, i.name into v_item
    from public.inventory_items ii
    join public.ingredients i on i.id = ii.ingredient_id
    join public.recipe_ingredients ri on ri.ingredient_id = ii.ingredient_id and ri.recipe_id = p_recipe
    where ii.id = v_line.inventory_item_id and not i.is_seasoning
    for update of ii;
    if not found then
      raise exception 'inventory item is not an ingredient of this recipe' using errcode = '22023';
    end if;

    v_amount := least(v_line.amount, v_item.quantity);
    if v_item.quantity - v_amount <= 0 then
      delete from public.inventory_items where id = v_item.id;
    else
      update public.inventory_items set quantity = quantity - v_amount where id = v_item.id;
    end if;

    v_log := v_log || jsonb_build_object(
      'inventory_item_id', v_item.id, 'ingredient_name', v_item.name, 'amount', v_amount
    );
  end loop;

  insert into public.cook_logs (session_id, recipe_id, deductions)
  values (p_session, p_recipe, v_log)
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.confirm_cook(uuid, uuid, jsonb) from public, anon;
grant execute on function public.confirm_cook(uuid, uuid, jsonb) to authenticated, service_role;
