-- M2：食譜與食譜食材（SPEC §3、§4）

create table public.recipes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  category    text not null default '其他' check (category in ('肉類','海鮮','蔬菜','蛋豆','飯麵','湯品','其他')),
  steps       jsonb not null default '[]', -- 做法步驟：字串陣列，一步一項，順序即步驟順序，可為空陣列
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.recipe_ingredients (
  recipe_id     uuid not null references public.recipes on delete cascade,
  ingredient_id uuid not null references public.ingredients,
  quantity      numeric,  -- 非調味料：必填且 > 0；調味料：必須為 null（由應用層驗證）
  primary key (recipe_id, ingredient_id)
);
create index on public.recipe_ingredients (ingredient_id);

create trigger set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

-- RLS：chef 讀寫；diner 無權限（她只看得到菜單快照） ---------------
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;

create policy "recipes: chef full access"
  on public.recipes for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

create policy "recipe_ingredients: chef full access"
  on public.recipe_ingredients for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

-- 資料表權限（託管專案不會自動授權；哪幾筆能讀寫仍由 RLS 決定）
grant select, insert, update, delete on public.recipes to authenticated;
grant select, insert, update, delete on public.recipe_ingredients to authenticated;

-- service_role：Edge Function 與 scripts/import-recipes.ts 使用
grant select, insert, update, delete on public.recipes to service_role;
grant select, insert, update, delete on public.recipe_ingredients to service_role;
