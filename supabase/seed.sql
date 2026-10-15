-- 預設食材（SPEC §3 Seed 資料）。可重複執行：名稱已存在就略過，不覆寫廚師改過的設定。
-- 託管專案套用方式：supabase db push --include-seed

insert into public.ingredients (name, category, unit, is_seasoning, default_shelf_life_days) values
  ('雞胸肉',   '肉類',   'g',  false, 3),
  ('牛排',     '肉類',   '片', false, 3),
  ('豬絞肉',   '肉類',   'g',  false, 2),
  ('雞蛋',     '蛋奶',   '顆', false, 21),
  ('牛奶',     '蛋奶',   'ml', false, 7),
  ('青蔥',     '蔬菜',   '支', false, 7),
  ('老薑',     '蔬菜',   '片', false, 14),
  ('大蒜',     '蔬菜',   '瓣', false, 30),
  ('九層塔',   '蔬菜',   '把', false, 5),
  ('高麗菜',   '蔬菜',   '顆', false, 7),
  ('洋蔥',     '蔬菜',   '顆', false, 30),
  ('日式麵條', '主食',   '包', false, 180),
  ('白米',     '主食',   'g',  false, 365),
  ('醬油',     '調味料', '瓶', true,  365),
  ('米酒',     '調味料', '瓶', true,  365),
  ('麻油',     '調味料', '瓶', true,  365),
  ('味醂',     '調味料', '瓶', true,  365),
  ('鹽',       '調味料', '包', true,  730),
  ('糖',       '調味料', '包', true,  730),
  ('黑胡椒',   '調味料', '罐', true,  365)
on conflict (name) do nothing;
