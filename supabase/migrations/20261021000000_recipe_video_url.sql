-- 追加 A：做菜影片連結（SPEC D18）。只存網址，選填；只有廚師讀得到（recipes 本來就只有 chef 可讀寫）。

alter table public.recipes
  add column video_url text check (video_url ~ '^https?://\S+$');

-- save_recipe 多一個 p_video_url。舊簽名先刪掉，避免兩個多載同時存在、呼叫時對不到。
drop function public.save_recipe(text, text, jsonb, jsonb, uuid, text);

create function public.save_recipe(
  p_name        text,
  p_category    text,
  p_steps       jsonb,
  p_lines       jsonb,          -- [{ingredient_id, quantity}]；調味料 quantity 為 null
  p_id          uuid default null,  -- null＝新增
  p_description text default null,
  p_video_url   text default null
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
    insert into public.recipes (name, description, category, steps, video_url)
    values (p_name, p_description, p_category, p_steps, p_video_url)
    returning id into v_id;
  else
    update public.recipes
    set name = p_name, description = p_description, category = p_category, steps = p_steps, video_url = p_video_url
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

revoke execute on function public.save_recipe(text, text, jsonb, jsonb, uuid, text, text) from public, anon;
grant execute on function public.save_recipe(text, text, jsonb, jsonb, uuid, text, text) to authenticated, service_role;
