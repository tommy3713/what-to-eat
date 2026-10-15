-- M0：使用者、白名單、推播訂閱（SPEC §3、§4、§5.1）

create type public.user_role as enum ('chef', 'diner');

-- 使用者 ---------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users on delete cascade,
  display_name text not null,
  role         public.user_role not null,
  created_at   timestamptz not null default now()
);

-- 白名單：只有在這張表裡的 email 才能登入
create table public.allowed_emails (
  email        text primary key check (email = lower(email)),  -- 一律小寫
  display_name text not null,
  role         public.user_role not null default 'diner'
);

-- 推播訂閱（一人多裝置） -----------------------------------------
create table public.push_subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles on delete cascade,
  endpoint        text not null unique,
  p256dh          text not null,
  auth            text not null,
  user_agent      text,
  created_at      timestamptz not null default now(),
  last_success_at timestamptz
);
create index on public.push_subscriptions (user_id);

-- 輔助函式 -------------------------------------------------------
-- security definer：在 RLS 政策內查 profiles 時不會再觸發 profiles 的 RLS（避免遞迴）
create function public.is_chef()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'chef'
  );
$$;

revoke execute on function public.is_chef() from public, anon;
grant execute on function public.is_chef() to authenticated;

-- 白名單檢查：auth.users 新增時，不在 allowed_emails 就拒絕；在名單內就建立 profile
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allowed public.allowed_emails%rowtype;
begin
  select * into v_allowed
  from public.allowed_emails
  where email = lower(new.email);

  if not found then
    raise exception 'email not allowed' using errcode = '42501';
  end if;

  insert into public.profiles (id, display_name, role)
  values (new.id, v_allowed.display_name, v_allowed.role);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.push_subscriptions enable row level security;

-- profiles：chef 讀全部；diner 讀自己
create policy "profiles: read own or chef reads all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_chef()));

-- allowed_emails：chef 讀寫；diner 無
create policy "allowed_emails: chef full access"
  on public.allowed_emails for all
  to authenticated
  using ((select public.is_chef()))
  with check ((select public.is_chef()));

-- push_subscriptions：chef 讀全部；diner 讀寫自己的
create policy "push_subscriptions: read own or chef reads all"
  on public.push_subscriptions for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_chef()));

create policy "push_subscriptions: diner inserts own"
  on public.push_subscriptions for insert
  to authenticated
  with check (user_id = (select auth.uid()) and not (select public.is_chef()));

create policy "push_subscriptions: diner updates own"
  on public.push_subscriptions for update
  to authenticated
  using (user_id = (select auth.uid()) and not (select public.is_chef()))
  with check (user_id = (select auth.uid()) and not (select public.is_chef()));

create policy "push_subscriptions: diner deletes own"
  on public.push_subscriptions for delete
  to authenticated
  using (user_id = (select auth.uid()) and not (select public.is_chef()));
