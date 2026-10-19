-- 追加 F：家人回覆「不點」與通知廚師（SPEC D20、§3、§4、§5.7、§6.4）
-- 每位用餐者對一張單只有三種狀態：還沒回／有點（order_items）／不點（order_skips），後兩者互斥

create table public.order_skips (
  session_id uuid not null references public.order_sessions on delete cascade,
  diner_id   uuid not null references public.profiles,
  created_at timestamptz not null default now(),
  primary key (session_id, diner_id)
);
create index on public.order_skips (diner_id);

alter table public.order_skips enable row level security;

-- chef 讀全部（家人回覆卡片）；diner 只讀自己的（別人選了不點，用餐者看不到）
create policy "order_skips: chef reads all"
  on public.order_skips for select
  to authenticated
  using ((select public.is_chef()));

create policy "order_skips: diner reads own"
  on public.order_skips for select
  to authenticated
  using (diner_id = (select auth.uid()));

-- diner 新增／刪除自己的：單未結束；新增時她在這張單不能還有點的菜（互斥）
create policy "order_skips: diner inserts own"
  on public.order_skips for insert
  to authenticated
  with check (
    diner_id = (select auth.uid())
    and not (select public.is_chef())
    and exists (
      select 1 from public.order_sessions s
      where s.id = order_skips.session_id and s.closed_at is null
    )
    and not exists (
      select 1 from public.order_items i
      where i.session_id = order_skips.session_id and i.diner_id = order_skips.diner_id
    )
  );

create policy "order_skips: diner deletes own"
  on public.order_skips for delete
  to authenticated
  using (
    diner_id = (select auth.uid())
    and not (select public.is_chef())
    and exists (
      select 1 from public.order_sessions s
      where s.id = order_skips.session_id and s.closed_at is null
    )
  );

-- order_items 的新增多一個條件：她在這張單沒有選「不點」（互斥的另一邊），其餘同 M3
drop policy "order_items: diner inserts own" on public.order_items;

create policy "order_items: diner inserts own"
  on public.order_items for insert
  to authenticated
  with check (
    diner_id = (select auth.uid())
    and not (select public.is_chef())
    and exists (
      select 1 from public.order_sessions s
      where s.id = order_items.session_id
        and s.closed_at is null
        and s.menu_snapshot @> jsonb_build_array(jsonb_build_object('recipe_id', order_items.recipe_id, 'chef_pick', false))
    )
    and not exists (
      select 1 from public.order_skips k
      where k.session_id = order_items.session_id and k.diner_id = order_items.diner_id
    )
  );

grant select, insert, delete on public.order_skips to authenticated;
grant select, insert, update, delete on public.order_skips to service_role;

alter publication supabase_realtime add table public.order_skips;

-- 送出回覆：把自己的點餐換成 p_recipe_ids，單一交易內（SPEC §3）
-- 陣列為空＝不點；不為空＝刪掉不點、補上新勾的。security invoker：上面的 RLS 照常生效
create function public.submit_my_order(p_session uuid, p_recipe_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_ids uuid[] := coalesce(p_recipe_ids, '{}');
begin
  if v_me is null or (select public.is_chef()) then
    raise exception 'only diners can submit an order' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.order_sessions s where s.id = p_session and s.closed_at is null
  ) then
    raise exception 'session is closed' using errcode = '42501';
  end if;

  delete from public.order_items
  where session_id = p_session and diner_id = v_me and not (recipe_id = any (v_ids));

  if cardinality(v_ids) = 0 then
    insert into public.order_skips (session_id, diner_id)
    values (p_session, v_me)
    on conflict (session_id, diner_id) do nothing;
  else
    delete from public.order_skips where session_id = p_session and diner_id = v_me;
    insert into public.order_items (session_id, diner_id, recipe_id)
    select distinct p_session, v_me, r from unnest(v_ids) as r
    on conflict (session_id, diner_id, recipe_id) do nothing;
  end if;
end;
$$;

revoke execute on function public.submit_my_order(uuid, uuid[]) from public, anon;
grant execute on function public.submit_my_order(uuid, uuid[]) to authenticated, service_role;

-- push_subscriptions：廚師也能寫自己的（只用來收家人回覆推播，D20）；讀的規則不變
drop policy "push_subscriptions: diner inserts own" on public.push_subscriptions;
drop policy "push_subscriptions: diner updates own" on public.push_subscriptions;
drop policy "push_subscriptions: diner deletes own" on public.push_subscriptions;

create policy "push_subscriptions: insert own"
  on public.push_subscriptions for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "push_subscriptions: update own"
  on public.push_subscriptions for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "push_subscriptions: delete own"
  on public.push_subscriptions for delete
  to authenticated
  using (user_id = (select auth.uid()));
