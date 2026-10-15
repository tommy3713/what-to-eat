-- M1：食材主檔與庫存批次（SPEC §3、§4）

-- 食材主檔（兼作「預設清單」） -------------------------------------
create table public.ingredients (
  id                       uuid primary key default gen_random_uuid(),
  name                     text not null unique,
  category                 text not null,  -- 肉類/海鮮/蛋奶/蔬菜/主食/調味料/其他
  unit                     text not null,  -- g, 顆, 片, 包, ml, 瓶, 份 ...
  is_seasoning             boolean not null default false,
  default_shelf_life_days  int,            -- 入庫時自動帶入有效期限
  created_at               timestamptz not null default now()
);

-- 庫存：同一食材可有多個「批次」，各自有期限 ----------------------
create table public.inventory_items (
  id            uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references public.ingredients,
  quantity      numeric not null check (quantity >= 0),
  purchased_on  date not null default current_date,
  expires_on    date not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.inventory_items (expires_on);
create index on public.inventory_items (ingredient_id);

-- updated_at 自動更新（M2 的 recipes 也會用到）
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at
  before update on public.inventory_items
  for each row execute function public.set_updated_at();

-- RLS：chef 讀寫；diner 無權限 --------------------------------------
alter table public.ingredients enable row level security;
alter table public.inventory_items enable row level security;

create policy "ingredients: chef full access"
  on public.ingredients for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

create policy "inventory_items: chef full access"
  on public.inventory_items for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

-- 資料表權限（託管專案不會自動授權；哪幾筆能讀寫仍由 RLS 決定）
grant select, insert, update, delete on public.ingredients to authenticated;
grant select, insert, update, delete on public.inventory_items to authenticated;

-- service_role：Edge Function 與 scripts/ 匯入腳本使用
grant select, insert, update, delete on public.ingredients to service_role;
grant select, insert, update, delete on public.inventory_items to service_role;
