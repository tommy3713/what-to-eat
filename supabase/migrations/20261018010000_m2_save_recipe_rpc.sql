-- 存食譜：食譜本體與食材關聯在同一個交易內寫入，任一步失敗就全部不寫，不會留下半成品。
-- 食譜編輯頁與 scripts/import-recipes.ts 共用。
-- security invoker：照呼叫者的權限執行，一般登入者仍受 RLS 限制（只有 chef 能寫），
-- service_role（匯入腳本）本來就繞過 RLS。

create function public.save_recipe(
  p_name        text,
  p_category    text,
  p_steps       jsonb,
  p_lines       jsonb,          -- [{ingredient_id, quantity}]；調味料 quantity 為 null
  p_id          uuid default null,  -- null＝新增
  p_description text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_id is null then
    insert into public.recipes (name, description, category, steps)
    values (p_name, p_description, p_category, p_steps)
    returning id into v_id;
  else
    update public.recipes
    set name = p_name, description = p_description, category = p_category, steps = p_steps
    where id = p_id
    returning id into v_id;

    if v_id is null then
      raise exception 'recipe not found' using errcode = 'P0002';
    end if;

    delete from public.recipe_ingredients where recipe_id = v_id;
  end if;

  insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity)
  select v_id, l.ingredient_id, l.quantity
  from jsonb_to_recordset(coalesce(p_lines, '[]'::jsonb)) as l(ingredient_id uuid, quantity numeric);

  -- 非調味料：數量必填且 > 0；調味料：數量必須為 null（SPEC §3）
  if exists (
    select 1
    from public.recipe_ingredients ri
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = v_id
      and (
        (i.is_seasoning and ri.quantity is not null)
        or (not i.is_seasoning and (ri.quantity is null or ri.quantity <= 0))
      )
  ) then
    raise exception 'invalid recipe ingredient quantity' using errcode = '22023';
  end if;

  return v_id;
end;
$$;

revoke execute on function public.save_recipe(text, text, jsonb, jsonb, uuid, text) from public, anon;
grant execute on function public.save_recipe(text, text, jsonb, jsonb, uuid, text) to authenticated, service_role;
