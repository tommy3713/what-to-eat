-- M4：吃完回饋與評分（SPEC §3、§4、§5.11、§5.12）

create table public.feedbacks (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.order_sessions,
  recipe_id   uuid not null,       -- 不設 FK，同 order_items
  recipe_name text not null,       -- 當下名稱快照，食譜日後改名仍可讀
  diner_id    uuid not null references public.profiles,
  content     text not null check (char_length(content) between 1 and 500),
  status      text not null default 'open' check (status in ('open', 'done')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  unique (session_id, recipe_id, diner_id)   -- 每人每道菜每張單一則，可修改
);
create index on public.feedbacks (status, created_at desc);
create index on public.feedbacks (recipe_id);

create table public.ratings (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.order_sessions,
  recipe_id  uuid not null,       -- 不設 FK，同 order_items
  diner_id   uuid not null references public.profiles,
  score      numeric(2,1) not null check (score >= 0 and score <= 5 and score * 2 = floor(score * 2)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, recipe_id, diner_id)   -- 每人每道菜每張單一個分數，可修改
);
create index on public.ratings (recipe_id);

create trigger set_updated_at
  before update on public.ratings
  for each row execute function public.set_updated_at();

-- 回饋的固定欄位：菜名取自該單的菜單快照；建立後單、菜、人、菜名不可改；
-- resolved_at 跟著 status 走（標為已處理時寫入，改回未處理時清掉）
create function public.feedbacks_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_name text;
begin
  if tg_op = 'INSERT' then
    select m ->> 'name' into v_name
    from public.order_sessions s, jsonb_array_elements(s.menu_snapshot) as m
    where s.id = new.session_id and m ->> 'recipe_id' = new.recipe_id::text;
    new.recipe_name := coalesce(v_name, new.recipe_name);
  else
    new.session_id := old.session_id;
    new.recipe_id := old.recipe_id;
    new.diner_id := old.diner_id;
    new.recipe_name := old.recipe_name;
    new.created_at := old.created_at;
  end if;

  if new.status = 'done' then
    new.resolved_at := coalesce(case when tg_op = 'UPDATE' and old.status = 'done' then old.resolved_at end, now());
  else
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

create trigger feedbacks_guard
  before insert or update on public.feedbacks
  for each row execute function public.feedbacks_guard();

-- 用餐者可否對這道菜回饋／評分（SPEC §4 feedbacks 的 ①②③）：
-- ① 單已結束 ② 是最近一張單（開了新單後舊單就不行）③ 她吃過：在 final_menu 內；
-- final_menu 為 null（被新單強制結束）時退回：廚師選的菜，或她自己點過的
create function public.can_review(p_session uuid, p_recipe uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.order_sessions s
    where s.id = p_session
      and s.closed_at is not null
      and s.id = (select l.id from public.order_sessions l order by l.opened_at desc limit 1)
      and (
        (s.final_menu is not null and p_recipe = any (s.final_menu))
        or (
          s.final_menu is null
          and (
            s.menu_snapshot @> jsonb_build_array(jsonb_build_object('recipe_id', p_recipe, 'chef_pick', true))
            or exists (
              select 1 from public.order_items oi
              where oi.session_id = s.id and oi.recipe_id = p_recipe and oi.diner_id = auth.uid()
            )
          )
        )
      )
  );
$$;

revoke execute on function public.can_review(uuid, uuid) from public, anon;
grant execute on function public.can_review(uuid, uuid) to authenticated, service_role;

-- RLS ------------------------------------------------------------
alter table public.feedbacks enable row level security;
alter table public.ratings enable row level security;

-- feedbacks：chef 讀寫全部（含更新 status）
create policy "feedbacks: chef full access"
  on public.feedbacks for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

-- diner 讀自己的（①②③；已處理的仍讀得到，只是不能改）
create policy "feedbacks: diner reads own"
  on public.feedbacks for select
  to authenticated
  using (diner_id = (select auth.uid()) and public.can_review(session_id, recipe_id));

create policy "feedbacks: diner inserts own"
  on public.feedbacks for insert
  to authenticated
  with check (
    diner_id = (select auth.uid())
    and not (select public.is_chef())
    and status = 'open'
    and public.can_review(session_id, recipe_id)
  );

create policy "feedbacks: diner updates own open"
  on public.feedbacks for update
  to authenticated
  using (diner_id = (select auth.uid()) and status = 'open' and public.can_review(session_id, recipe_id))
  with check (diner_id = (select auth.uid()) and status = 'open' and public.can_review(session_id, recipe_id));

create policy "feedbacks: diner deletes own open"
  on public.feedbacks for delete
  to authenticated
  using (diner_id = (select auth.uid()) and status = 'open' and public.can_review(session_id, recipe_id));

-- ratings：chef 讀寫全部；diner 只能讀寫自己的（①②③，不受「已處理」鎖定）
create policy "ratings: chef full access"
  on public.ratings for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

create policy "ratings: diner reads own"
  on public.ratings for select
  to authenticated
  using (diner_id = (select auth.uid()) and public.can_review(session_id, recipe_id));

create policy "ratings: diner inserts own"
  on public.ratings for insert
  to authenticated
  with check (
    diner_id = (select auth.uid())
    and not (select public.is_chef())
    and public.can_review(session_id, recipe_id)
  );

create policy "ratings: diner updates own"
  on public.ratings for update
  to authenticated
  using (diner_id = (select auth.uid()) and public.can_review(session_id, recipe_id))
  with check (diner_id = (select auth.uid()) and public.can_review(session_id, recipe_id));

create policy "ratings: diner deletes own"
  on public.ratings for delete
  to authenticated
  using (diner_id = (select auth.uid()) and public.can_review(session_id, recipe_id));

-- 資料表權限（託管專案不會自動授權；哪幾筆能讀寫仍由 RLS 決定）
grant select, insert, update, delete on public.feedbacks to authenticated;
grant select, insert, update, delete on public.ratings to authenticated;
grant select, insert, update, delete on public.feedbacks to service_role;
grant select, insert, update, delete on public.ratings to service_role;

-- Realtime（SPEC §3）
alter publication supabase_realtime add table public.feedbacks, public.ratings;

-- 平均分數：所有登入者可呼叫，只回傳彙總，不洩漏個別評分（SPEC §3、§5.12） --------
create function public.get_recipe_ratings(p_recipe_ids uuid[])
returns table (recipe_id uuid, avg_score numeric, rating_count int)
language sql
stable
security definer
set search_path = ''
as $$
  select r.recipe_id, round(avg(r.score), 1), count(*)::int
  from public.ratings r
  where r.recipe_id = any (p_recipe_ids)
  group by r.recipe_id;
$$;

revoke execute on function public.get_recipe_ratings(uuid[]) from public, anon;
grant execute on function public.get_recipe_ratings(uuid[]) to authenticated, service_role;
