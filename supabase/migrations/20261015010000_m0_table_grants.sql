-- 新版 Supabase 專案不會自動把 public schema 的新表授權給 API 角色，
-- 沒有 GRANT 時連 RLS 都還沒判斷就會回 42501 permission denied。
-- 這裡只授權資料表層級的操作；哪幾筆能讀寫仍由 RLS 政策決定（SPEC §4）。
-- anon（未登入）不需要存取任何表，因此不授權。

-- profiles：只有讀取（新增由 handle_new_user trigger 以 security definer 執行）
grant select on public.profiles to authenticated;

-- allowed_emails：RLS 限 chef 讀寫
grant select, insert, update, delete on public.allowed_emails to authenticated;

-- push_subscriptions：RLS 限 chef 讀全部、diner 讀寫自己的
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- service_role：Edge Function 使用（繞過 RLS，但仍需要資料表權限）
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.allowed_emails to service_role;
grant select, insert, update, delete on public.push_subscriptions to service_role;
