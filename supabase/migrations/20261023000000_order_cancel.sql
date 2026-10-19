-- 追加 E：取消整張單（SPEC D19、§5.8、§6.3）
-- 只記一個時間戳；取消的單仍是「最近一張」，兩端都當作還沒開單

alter table public.order_sessions
  add column cancelled_at timestamptz,
  add constraint order_sessions_cancel_after_confirm
    check (cancelled_at is null or final_menu is not null);

-- 取消：是最近一張 → 已確認、未取消 → 沒有做好任何一道 → 刪掉這張單的回饋與評分 → 記下取消時間
-- 只給 Edge Function cancel-order 用（它驗證呼叫者是 chef，並在取消後推播）
create function public.cancel_order(p_session uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_session public.order_sessions%rowtype;
begin
  select * into v_session from public.order_sessions where id = p_session for update;
  if not found then
    raise exception 'session not found' using errcode = 'P0002';
  end if;
  if v_session.id <> (select l.id from public.order_sessions l order by l.opened_at desc limit 1) then
    raise exception 'only the latest session can be cancelled' using errcode = '55000';
  end if;
  if v_session.final_menu is null then
    raise exception 'session is not confirmed' using errcode = '55000';
  end if;
  if v_session.cancelled_at is not null then
    raise exception 'session already cancelled' using errcode = '55000';
  end if;
  if exists (select 1 from public.cook_logs where session_id = p_session) then
    raise exception 'a dish has been cooked' using errcode = '55000';
  end if;

  delete from public.feedbacks where session_id = p_session;
  delete from public.ratings where session_id = p_session;
  update public.order_sessions set cancelled_at = now() where id = p_session;
end;
$$;

revoke execute on function public.cancel_order(uuid) from public, anon, authenticated;
grant execute on function public.cancel_order(uuid) to service_role;

-- 已取消的單不能「做好了」：在寫入做菜紀錄前擋下（confirm_cook 經由這裡寫 cook_logs）
create function public.cook_logs_reject_cancelled()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.order_sessions s
    where s.id = new.session_id and s.cancelled_at is not null
  ) then
    raise exception 'session is cancelled' using errcode = '55000';
  end if;
  return new;
end;
$$;

create trigger cook_logs_reject_cancelled
  before insert on public.cook_logs
  for each row execute function public.cook_logs_reject_cancelled();

-- 回饋／評分資格：多一個條件「單沒有被取消」，其餘同 M4
create or replace function public.can_review(p_session uuid, p_recipe uuid)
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
      and s.cancelled_at is null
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
