# SPEC：家庭點餐與冰箱管理 PWA

> 本文件是需求與驗收的唯一依據。Claude Code 實作時，**文件沒寫的功能一律不做**；有疑問先問，不自行發明。
> 技術棧與工作規則請見 `CLAUDE.md`，UI 畫面請見 `docs/design/`。

---

## 1. 產品概述

解決每天「這餐要吃什麼」的煩惱。

| 角色 | 識別 | 能做的事 |
|---|---|---|
| 廚師 `chef` | 本人（單一） | 管理庫存與食譜、發起點餐、檢視訂單與家人回覆、確認今日菜單（同時結束點餐）、確認扣庫存；可選擇開啟「家人回覆」推播 |
| 用餐者 `diner` | 老婆，未來可能有更多人 | 接收推播、從菜單多選點餐或回覆「這餐不點／不加點」、在結束前修改自己的選擇 |

**使用者與環境**
- 用餐者手機：iPhone，iOS 16.4 以上。廚師會先替她把網頁「加入主畫面」。
- 語言：繁體中文。時區：Asia/Taipei。日期以本地日期計算。

---

## 2. 已確認的產品決策

| # | 決策 |
|---|---|
| D1 | 食譜只綁定「主要食材」並標註所需數量；調味料只檢查「有 / 沒有」，不扣數量 |
| D2 | 做完菜以「確認扣除」處理：系統預填 → 廚師可微調 → 確認後才扣庫存。不全自動 |
| D3 | 入庫採「預設清單」：選品項 → 輸入數量 → 有效期限依預設天數自動帶入，可改。不做條碼與拍照 |
| D4 | 用餐者可**多選**菜色；**無備註欄**；**訂單無狀態**；同一時間**只有一張進行中的點餐單** |
| D5 | 可有多位用餐者；推播以「裝置」為單位，一人可有多支裝置 |
| D6 | 按下「請家人點餐」當下，把菜單（所有啟用中的食譜，各附「當下食材是否不足」與「是否建議優先吃」標記）**快照**固定下來 |
| D7 | 用餐者可看到其他人已點了什麼 |
| D8 | 用餐者送出後，在廚師「確認今日菜單」（即結束點餐，見 D16）前都可修改 |
| D9 | 廚師訂單頁**依菜色彙總**（例：三杯雞胸肉 ×2：老婆、媽媽） |
| D10 | 點餐單只有開／關（`closed_at`），不是訂單狀態；廚師確認今日菜單（D16）即關閉 |
| D11 | **材料不足的菜仍可點。** 菜單列出所有啟用中的食譜，不足者標示「食材不足・廚師會先採買」 |
| D12 | **待買清單**：依已點的菜與目前庫存，算出還缺什麼，供廚師採買；買回來入庫後自動消失 |
| D13 | **吃完回饋**：單結束後，用餐者可對自己點過的每道菜留下文字回饋；廚師看到後回去修改食譜並標為已處理。回饋不是點餐備註（點餐時仍無備註欄） |
| D14 | **評分**：吃完後用餐者可對點過的每道菜打 0–5 分（以 0.5 為單位）。每道菜的平均分數與人數顯示在用餐者的菜單、廚師的食譜列表與編輯頁 |
| D15 | **兩種開單模式（每次開單二選一）**：`pick`＝讓家人點（原流程）；`fixed`＝廚師決定今日主菜單，家人**不能更動主菜單**，但**仍可從其餘菜色額外加點**。兩種模式的菜單快照都含所有啟用中的食譜，`fixed` 以 `chef_pick = true` 標出廚師選的菜；`order_items` 在 `fixed` 單中只代表「加點」。`fixed` 至少選 1 道，食材不足的也可選。其餘規則（快照、同時只有一張單、結束、推播）相同 |
| D16 | **廚師最後確認**：家人點完（或加點）後，廚師按「確認今日菜單」，從候選菜（廚師主菜單＋家人點的）勾選最後要做的，預設全選，至少 1 道。**確認同時結束點餐**（取代原「結束點餐」），並寫入 `final_menu`。確認前不能按「做好了」。確認後家人在 `/order` 看到最終菜單，自己點了但沒做的菜標示「這次沒做」。不推播（App 內即時更新）。這是單的開／關加一份最終名單，**不是訂單狀態流程** |
| D17 | **菜色分類**：每道食譜有**一個**分類，固定七選一：肉類／海鮮／蔬菜／蛋豆／飯麵／湯品／其他（寫死在程式的常數與資料庫 check，不做分類管理介面）。所有列出菜色的畫面（廚師食譜列表、`/chef/start` 選菜、用餐者 `/order` 的菜單與加點區）頂端都有搜尋框（廚師端）與分類篩選列：「全部」＋七個分類。分類只是篩選與瀏覽，**不改變**排序規則與可否點選 |
| D18 | **做菜影片連結**：食譜可附一個影片網址（選填，例如 Instagram Reels），食譜編輯頁有「看做菜影片」按鈕，以新視窗開啟原影片。**只有廚師看得到**：不進菜單快照、用餐者端不顯示。App 只存網址，不下載、不嵌入、不讀取影片內容 |
| D19 | **取消整張單重來**：廚師「確認今日菜單」之後、這張單**還沒有任何一道菜按過「做好了」**之前，可以取消整張單。取消只在單上記下 `cancelled_at`（和 `closed_at` 一樣是時間戳，不是訂單狀態流程）；取消後兩端都把這張單當作「還沒開單」，廚師再按「請家人點餐」從頭開始。家人點的紀錄保留，但這張單不能回饋、評分、做好了，也不進待買清單；取消前家人已經留下的回饋與評分一併刪除。取消時推播通知家人。取消後的單仍是「最近一張」，所以上一張單不會重新出現 |
| D20 | **家人回覆與通知廚師**：開單後，每位用餐者對這張單只有三種狀態：**還沒回**、**有點**（`pick`「點了 N 道」／`fixed`「加點 N 道」）、**不點**（`pick`「這餐不點」／`fixed`「不加點」）。沒勾任何菜時，原本的送出按鈕改為「這餐不點」（`pick`）或「不加點，就吃這些」（`fixed`）。「不點」以 `order_skips` 一列記錄，和她在同一張單的 `order_items` 互斥；確認前都能改。廚師訂單頁確認前顯示「家人回覆」卡片；每次有家人送出（含修改），推播給**已開啟通知的廚師裝置**，同一張單只留最新一則。廚師不用等所有人回覆，隨時可確認。這只是每人一個回覆，**不是訂單狀態流程** |
| D21 | **訂單頁看食譜**：廚師在 `/chef/orders`「訂單」分頁點任一道菜的菜名區，進入該食譜的**唯讀**頁 `/chef/orders/recipes/:id`，邊做邊看。內容是食譜**目前**的版本（不是開單快照），只有廚師看得到。主要食材與調味料依目前庫存標出缺的（§5.4 `missingFor`）。頁首「編輯」進入既有的食譜編輯頁，返回或存檔後回到唯讀頁。不改資料表與權限 |

---

## 3. 資料模型

所有資料表建立於 `public` schema，全部啟用 RLS。以下為欄位與約束的**權威定義**，migration 以此為準。

```sql
create type user_role as enum ('chef', 'diner');

-- 使用者 ---------------------------------------------------------
create table profiles (
  id           uuid primary key references auth.users on delete cascade,
  display_name text not null,
  role         user_role not null,
  created_at   timestamptz not null default now()
);

-- 白名單：只有在這張表裡的 email 才能登入（見 §5.1）
create table allowed_emails (
  email        text primary key,          -- 一律小寫
  display_name text not null,
  role         user_role not null default 'diner'
);

-- 食材主檔（兼作「預設清單」） -------------------------------------
create table ingredients (
  id                       uuid primary key default gen_random_uuid(),
  name                     text not null unique,
  category                 text not null,  -- 肉類/海鮮/蛋奶/蔬菜/主食/調味料/其他
  unit                     text not null,  -- g, 顆, 片, 包, ml, 瓶, 份 ...
  is_seasoning             boolean not null default false,
  default_shelf_life_days  int,            -- 入庫時自動帶入有效期限
  created_at               timestamptz not null default now()
);

-- 庫存：同一食材可有多個「批次」，各自有期限 ----------------------
create table inventory_items (
  id            uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references ingredients,
  quantity      numeric not null check (quantity >= 0),
  purchased_on  date not null default current_date,
  expires_on    date not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on inventory_items (expires_on);
create index on inventory_items (ingredient_id);

-- 食譜 -----------------------------------------------------------
create table recipes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  category    text not null default '其他' check (category in ('肉類','海鮮','蔬菜','蛋豆','飯麵','湯品','其他')),
  prep_steps  jsonb not null default '[]', -- 備料步驟（洗、切、醃等下鍋前的準備）：字串陣列，一步一項，可為空陣列
  steps       jsonb not null default '[]', -- 做法步驟：字串陣列，一步一項，順序即步驟順序，可為空陣列
  video_url   text check (video_url ~ '^https?://\S+$'), -- 做菜影片網址（D18），選填
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table recipe_ingredients (
  recipe_id     uuid not null references recipes on delete cascade,
  ingredient_id uuid not null references ingredients,
  quantity      numeric,  -- 非調味料：必填且 > 0；調味料：必須為 null（由應用層驗證）
  primary key (recipe_id, ingredient_id)
);

-- 點餐 -----------------------------------------------------------
create table order_sessions (
  id            uuid primary key default gen_random_uuid(),
  opened_by     uuid not null references profiles,
  opened_at     timestamptz not null default now(),
  closed_at     timestamptz,
  final_menu    uuid[],       -- 廚師確認後的最終菜單（recipe_id 陣列）；null＝尚未確認，或被新單強制結束（此時以「候選」為準，見 §5.8）
  cancelled_at  timestamptz,  -- 廚師取消整張單的時間（D19）；null＝沒有取消。只有已確認（final_menu 不為 null）的單能有值
  mode          text not null default 'pick' check (mode in ('pick','fixed')),  -- pick＝讓家人點；fixed＝廚師決定菜單
  menu_snapshot jsonb not null   -- [{recipe_id, name, description, category, short, uses_expiring, chef_pick}]（兩種模式都含所有啟用中的食譜；`chef_pick` 在 `pick` 單恆為 false），short = 開單當下食材不足；uses_expiring = 開單當下使用了快到期食材
);
-- 同一時間只能有一張進行中的單
create unique index one_open_session on order_sessions ((true)) where closed_at is null;

create table order_items (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references order_sessions on delete cascade,
  diner_id   uuid not null references profiles,
  recipe_id  uuid not null,       -- 不設 FK：食譜日後被刪除時，歷史單仍可讀（名稱在 snapshot）
  created_at timestamptz not null default now(),
  unique (session_id, diner_id, recipe_id)
);

-- 家人回覆「不點」（D20）：有這列＝這位用餐者在這張單選了「這餐不點／不加點」；與她在同一張單的 order_items 互斥
create table order_skips (
  session_id uuid not null references order_sessions on delete cascade,
  diner_id   uuid not null references profiles,
  created_at timestamptz not null default now(),
  primary key (session_id, diner_id)
);

-- 送出回覆：submit_my_order(p_session uuid, p_recipe_ids uuid[])，security invoker（RLS 照常生效）。
-- 單一交易內把自己的 order_items 換成 p_recipe_ids：陣列為空＝不點（刪除自己的 order_items、寫入 order_skips）；
-- 陣列不為空＝刪除自己的 order_skips。用餐者送出點餐一律走這支函式，不再直接新增／刪除 order_items。

-- 做菜紀錄（扣庫存的稽核紀錄；不是訂單狀態） ---------------------
create table cook_logs (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid references order_sessions,
  recipe_id  uuid not null,
  cooked_at  timestamptz not null default now(),
  deductions jsonb not null       -- [{inventory_item_id, ingredient_name, amount}]
);

-- 用餐回饋 -------------------------------------------------------
create table feedbacks (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references order_sessions,
  recipe_id   uuid not null,       -- 不設 FK，同 order_items
  recipe_name text not null,       -- 當下名稱快照，食譜日後改名仍可讀
  diner_id    uuid not null references profiles,
  content     text not null check (char_length(content) between 1 and 500),
  status      text not null default 'open' check (status in ('open', 'done')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  unique (session_id, recipe_id, diner_id)   -- 每人每道菜每張單一則，可修改
);
create index on feedbacks (status, created_at desc);
create index on feedbacks (recipe_id);

-- 評分 -----------------------------------------------------------
create table ratings (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references order_sessions,
  recipe_id  uuid not null,       -- 不設 FK，同 order_items
  diner_id   uuid not null references profiles,
  score      numeric(2,1) not null check (score >= 0 and score <= 5 and score * 2 = floor(score * 2)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, recipe_id, diner_id)   -- 每人每道菜每張單一個分數，可修改
);
create index on ratings (recipe_id);

-- 平均分數：security definer 函式，所有登入者可呼叫，只回傳彙總，不洩漏個別評分
-- get_recipe_ratings(p_recipe_ids uuid[]) returns table (recipe_id uuid, avg_score numeric, rating_count int)

-- 推播訂閱（一人多裝置） -----------------------------------------
create table push_subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles on delete cascade,
  endpoint        text not null unique,
  p256dh          text not null,
  auth            text not null,
  user_agent      text,
  created_at      timestamptz not null default now(),
  last_success_at timestamptz
);
```

**Realtime**：啟用於 `order_sessions`、`order_items`、`order_skips`、`feedbacks`、`ratings`。

**Seed 資料**（`supabase/seed.sql`）：預設食材約 20 筆，數值以下表為準。

| 食材 | 分類 | 單位 | 調味料 | 預設保存天數 |
|---|---|---|---|---|
| 雞胸肉 | 肉類 | g | 否 | 3 |
| 牛排 | 肉類 | 片 | 否 | 3 |
| 豬絞肉 | 肉類 | g | 否 | 2 |
| 雞蛋 | 蛋奶 | 顆 | 否 | 21 |
| 牛奶 | 蛋奶 | ml | 否 | 7 |
| 青蔥 | 蔬菜 | 支 | 否 | 7 |
| 老薑 | 蔬菜 | 片 | 否 | 14 |
| 大蒜 | 蔬菜 | 瓣 | 否 | 30 |
| 九層塔 | 蔬菜 | 把 | 否 | 5 |
| 高麗菜 | 蔬菜 | 顆 | 否 | 7 |
| 洋蔥 | 蔬菜 | 顆 | 否 | 30 |
| 日式麵條 | 主食 | 包 | 否 | 180 |
| 白米 | 主食 | g | 否 | 365 |
| 醬油 | 調味料 | 瓶 | 是 | 365 |
| 米酒 | 調味料 | 瓶 | 是 | 365 |
| 麻油 | 調味料 | 瓶 | 是 | 365 |
| 味醂 | 調味料 | 瓶 | 是 | 365 |
| 鹽 | 調味料 | 包 | 是 | 730 |
| 糖 | 調味料 | 包 | 是 | 730 |
| 黑胡椒 | 調味料 | 罐 | 是 | 365 |

---

## 4. 權限（RLS）

建立輔助函式 `is_chef()`：目前使用者在 `profiles` 的 role 為 `chef`。

| 資料表 | chef | diner |
|---|---|---|
| profiles | 讀全部 | 讀自己 |
| allowed_emails | 讀寫 | 無 |
| ingredients / inventory_items / recipes / recipe_ingredients | 讀寫 | **無權限**（她只看得到菜單快照） |
| order_sessions | 讀寫 | 只讀 |
| order_items | 讀寫 | 讀同一張進行中單的全部；只能新增／刪除**自己的**，且該單 `closed_at is null`，且該菜在 `menu_snapshot` 內、**`chef_pick` 不為 true**（廚師選的菜不能被加點或取消，由資料庫 trigger／policy 驗證） |
| order_skips | 讀全部 | 只讀**自己的**；只能新增／刪除自己的，且該單 `closed_at is null`（D20） |
| cook_logs | 讀寫 | 無 |
| feedbacks | 讀寫全部（含更新 status） | 只能讀、新增、修改、刪除**自己的**，且須同時滿足：① 該單 `closed_at is not null` 且沒有被取消（`cancelled_at is null`，D19）；② 該單是**最近一張**已結束的單；③ 這道菜是她「吃過」的：該菜在該單的 `final_menu` 內；若 `final_menu` 為 null（被新單強制結束）則退回舊規則——廚師選的菜（`chef_pick`）或她自己點過的（`order_items` 有對應列）；④ 該則 `status = 'open'`（廚師標為已處理後不可再改） |
| ratings | 讀寫全部 | 只能讀、新增、修改、刪除**自己的**，條件同 feedbacks 的 ①②③（單已結束、是最近一張、是她吃過的菜）；**不受廚師「已處理」鎖定**。不能直接讀別人的分數，只能透過 `get_recipe_ratings` 取得平均 |
| push_subscriptions | 讀全部；讀寫**自己的**（D20，只用來收家人回覆推播） | 讀寫**自己的** |

---

## 5. 業務規則

### 5.1 登入
- 方式：**Email OTP（6 位數驗證碼）**，在 PWA 內輸入。
- **不使用 magic link**。原因：iOS 上從信件點連結會開在 Safari，登入狀態不會進到「主畫面 App」。
- Supabase 的 Email 範本需使用 `{{ .Token }}`。
- 白名單：資料庫 trigger `handle_new_user` 在 `auth.users` 新增時檢查 `allowed_emails`；不在名單內則拒絕，在名單內則建立 `profiles`。
- 廚師的 email 在初始化時手動寫入 `allowed_emails`（role = chef）。新增用餐者由「設定」頁維護白名單。

### 5.2 到期狀態
`today` 為 Asia/Taipei 本地日期，常數 `EXPIRY_WARN_DAYS = 3`。

| 狀態 | 條件 | 顏色 |
|---|---|---|
| 已過期 | `expires_on < today` | 紅 |
| 即將到期 | `0 <= expires_on - today <= 3` | 橘 |
| 正常 | 其他 | 綠 |

### 5.3 有效庫存
- 「有效批次」＝未過期且 `quantity > 0`。
- 已過期批次**不計入**可做判定，但仍顯示為紅色，直到廚師手動刪除。

### 5.4 「現在可做」判定（純函式 `lib/makeable.ts`，需單元測試）
對食譜的每個 `recipe_ingredient`：
- 非調味料：同一食材所有有效批次的數量總和 `>= 所需數量`
- 調味料：存在任一有效批次

全部通過才算「可做」。不可做的食譜要能列出缺少的食材（供廚師端顯示）。

另提供 `missingFor(recipe, inventory, today)`：回傳缺少的食材清單。非調味料回傳 `{ingredient, need, have, short}`（`short = need - have > 0`）；調味料回傳 `{ingredient, isSeasoning: true}`（沒有任何有效批次）。可做 ＝ 缺少清單為空。

### 5.5 優先消耗標記
食譜若使用了「有效且即將到期（≤3 天）」的**非調味料**食材，標記 `uses_expiring = true`。廚師端與用餐者端的菜單都顯示「建議優先吃」標籤。排序上，同一組內（食材足夠／不足各自）建議優先吃的排在前面。

### 5.6 發起點餐
1. 廚師按「請家人點餐」，進入 `/chef/start`，頂端用分段控制選模式：**我來決定菜單**（`fixed`）或**讓家人點**（`pick`）。預設為上次使用的模式（本機記憶即可）。
   - `pick`：不需再選，直接以下列規則組成菜單。
   - `fixed`：列出所有啟用中的食譜（排序同下，每項顯示食材足夠或「缺料：…」、建議優先吃、平均評分），廚師勾選；至少選 1 道才能按「通知家人今日菜單」。缺料的菜可選，之後進待買清單。
2. `pick` 模式：前端取所有 `is_active` 的食譜組成菜單，並以 §5.4 逐道標記 `short`（食材不足）。**只有「沒有任何啟用中的食譜」才阻擋並提示**；食材不足不阻擋。
   菜單順序：食材足夠者在前、不足者在後，各組內「建議優先吃」者在前，其餘依食譜名稱排序。
3. 若已有進行中的單，先跳確認視窗：「目前有進行中的點餐單，開新單會結束舊單」。
4. 呼叫 Edge Function `open-order`（§6，帶 `mode`）：關閉舊單 → 建立新單（寫入 `mode` 與 `menu_snapshot`）→ 推播給所有用餐者裝置。

### 5.6.1 分類篩選（共用元件 `CategoryFilter`）
- 水平捲動的膠囊列：全部、肉類、海鮮、蔬菜、蛋豆、飯麵、湯品、其他。單選，預設「全部」。
- **已選數量徽章**：在 `/chef/start` 與用餐者點餐／加點區，每個分類膠囊右側顯示該分類內「已選」的數量（0 不顯示），避免選了卻看不到。切換分類不會清掉已選。
- 篩選與搜尋是純前端（菜單快照已含 `category`），搜尋比對菜名與說明；廚師端食譜列表另可比對食材名。兩者可疊加。
- **「全部」檢視依分類分組**：依固定順序（肉類→其他）顯示分組標題（分類名＋道數），空分類不顯示；選了某個分類則只顯示該組。分類膠囊列要放在清單上方、捲動時固定在頂端（sticky）。
- 組內排序規則不變（食材足夠在前、建議優先吃在前、再依名稱）。無結果顯示「這個分類目前沒有菜」。
- 篩選狀態只存在畫面，不持久化。

### 5.7 用餐者點餐（`pick`）與查看菜單（`fixed`）
- **`fixed` 模式**：`/order` 分兩區。①「今天吃這些」＝`chef_pick` 的菜，唯讀（菜名、說明、平均評分，無勾選，不顯示「食材不足」與「建議優先吃」）；②「想多吃點？可以加點」＝其餘菜色，多選、送出／更新、結束前可改，規則同下（含他人已點、平均評分；不顯示「食材不足」，因為廚師會依加點補採買）。單結束後同樣切換為「已結束」並可進入回饋。
- 以下為 `pick` 與 `fixed` 加點區共用的規則。
- 只能從 `menu_snapshot` 選，**多選**，無數量、無備註。
- 每道菜顯示「建議優先吃」標籤（`uses_expiring`）與平均評分（「★ 4.5（8 人評分」；尚無評分則顯示「尚無評分」）。平均分數即時讀取 `get_recipe_ratings`，不放進快照。
- `short = true` 的菜照常可點，卡片上顯示「食材不足・廚師會先採買」。用餐者看不到缺哪些食材（庫存對她不可見）。
- 送出後，在單未結束前可隨時修改；送出與修改都呼叫 `submit_my_order`（§3），成功後呼叫 Edge Function `notify-chef`（§6.4，失敗不影響送出、不提示）。
- **底部按鈕**（D20）：有勾菜時為「送出點餐（N 道）」／「送出加點（N 道）」（已送出過則為「更新…」）；**沒勾任何菜**時改為「這餐不點」（`pick`，次要樣式：白底綠框）或「不加點，就吃這些」（`fixed`，主要樣式），下方小字提示「想吃的話，勾上面的菜…」。按下即以空陣列送出（＝不點）。
- **等待確認畫面**：自己已回覆（有點或不點）、單還沒結束時，`/order` 預設顯示等待畫面：
  - 有點：「點好了」（`fixed`「加點好了」），列出自己點的菜（`fixed` 另列廚師決定的主菜單），按鈕「修改點餐」（`fixed`「修改加點」）。
  - 不點：「好，這餐不點」（`fixed`「好，就吃這些」），`fixed` 列出廚師決定的主菜單，自己那一行顯示「這餐不點」／「不加點」，按鈕「我想點餐」（`fixed`「我想加點」）。
  - 按鈕都回到菜單（保留目前的選擇）；在菜單畫面可按「返回」不改直接回到等待畫面。更新送出後回到等待畫面；把自己點的全部取消後送出即成為「不點」。廚師確認後即時切換為「今日菜單確定了」。兩種模式共用同一個畫面。
- 可看到其他人已點的菜（顯示名字）。
- 單結束（廚師確認）後，頁面即時切換為「今日菜單確定了」：列出最終菜單（`final_menu`），並對她點過但未入選的菜顯示「你點的『X』這次沒做」。不可再改。

### 5.8 廚師訂單頁與最終確認
- **候選菜**＝廚師主菜單（`chef_pick`）∪ 至少一人點的菜。確認前，訂單頁列出候選菜（不顯示「做好了」），底部主按鈕為「確認今日菜單」。
- **確認**：按下開底部面板，列出候選菜（來源：你決定／誰點的、缺料標示），預設全選，可取消勾選，至少 1 道；按「確認，今天做 N 道」呼叫 Postgres 函式 `confirm_menu(p_session, p_recipe_ids)`，單一交易內：驗證 chef → 單未結束 → `p_recipe_ids` ⊂ 候選菜 → 寫入 `final_menu` 並 `closed_at = now()`。
- **確認後**：訂單頁上半是最終菜單（每道有「做好了」「缺料」「✓ 已做」），下方「這次不做」列出被取消的候選菜（灰色）。**只有最終菜單內的菜可以按「做好了」**（`confirm_cook` 驗證）。
- 確認前的「待買清單」以候選菜計算；確認後改以 `final_menu` 內尚未做的菜計算。
- 原「結束點餐」按鈕由「確認今日菜單」取代；開新單強制結束舊單時不經確認，`final_menu` 為 null。
- `fixed` 模式：上半列出廚師選的菜（不顯示人名與份數），下半「家人加點」依菜色彙總（`菜名 ×人數：人名`）；每道都有「做好了」「缺料：…」「✓ 已做」。按鈕文字為「結束今日菜單」。
- 依菜色彙總：`菜名 ×人數：人名、人名`。
- **家人回覆**（D20）：確認前，狀態列下方有「家人回覆 N／M 人」卡片（M＝所有 `role = diner` 的人），每人一行：「點了 N 道」（`fixed`「加點 N 道」）、「這餐不點」（`fixed`「不加點」）或灰字「還沒回」。狀態以文字表示，不單靠顏色。卡片下方提示「不用等所有人回覆，隨時可以按「確認今日菜單」」。確認後不再顯示。
- 即時更新（Realtime）。
- 主按鈕為「確認今日菜單」（見上，同時結束點餐）。
- **取消這張單**（D19）：確認後、還沒有任何一道菜「做好了」時，訂單頁最下方有「取消這張單」。按下開底部面板防手滑：標題「取消這張單？」、說明「家人會收到通知，點的菜會一起清掉，之後要重新請家人點餐」，按鈕「先不要」與「取消這張單」。確認後呼叫 Edge Function `cancel-order`（§6.3）。只要有一道菜做好了，按鈕就不出現（資料庫也會擋）。取消後訂單頁回到「還沒有點餐單」。
- **看食譜**（D21）：「訂單」分頁每張菜卡（確認前的主菜單與候選菜、確認後的最終菜單與「這次不做」）的菜名區可點，菜名旁有「›」，進入 `/chef/orders/recipes/:id`；「做好了」按鈕和菜名區分開，點按鈕不會進食譜。唯讀頁依序顯示：
  - 頁首：返回（回到訂單頁）、標題「食譜」、右上「編輯」（進入 `/chef/recipes/:id`；從這裡進去的編輯頁，返回與存檔後都回到唯讀頁）。
  - 菜名、分類、平均評分（§5.12，沒有評分顯示「尚無評分」）、一句說明（沒有就不顯示）。
  - 「看做菜影片」（D18，有網址才出現，新視窗開啟）。
  - 主要食材：每列「名稱＋所需數量單位」；目前有效庫存不夠的，另標「缺 N 單位」（N＝`missingFor` 的 `short`）。
  - 調味料：標籤列；沒有任何有效批次的，標籤寫「名稱・沒有」。
  - 備料、做法：各自編號的步驟清單；空的那段顯示「沒有寫備料」「沒有寫做法」。
  - 全頁沒有任何可修改的欄位，也不顯示回饋橫幅。
  - 狀態：載入中、讀取失敗（可重試）、找不到這道食譜；食譜已停用時照常顯示，頂端加一行「這道食譜已停用」。
  - 缺料標示隨庫存變動更新（和訂單頁同一份庫存資料），不額外訂閱 Realtime。

### 5.9 做好了 → 確認扣除
1. 訂單頁每道菜旁有「做好了」。
2. 開啟底部面板，顯示預填的扣除清單，**只含非調味料**。
3. 預填規則 **FEFO**（先到期先扣）：從最早到期的有效批次開始扣，跨批次累計到滿足所需數量。純函式 `lib/fefo.ts`，需單元測試。庫存不足時，預填為「該食材全部有效庫存」並標示「庫存不足，差 N」，廚師仍可確認扣除（實際庫存不會扣成負數）。
4. 廚師可逐項微調數量，確認後呼叫 Postgres 函式 `confirm_cook(p_session, p_recipe, p_deductions)`，在**單一交易**內：驗證為 chef → 扣減 `inventory_items.quantity`（不得小於 0；歸零的批次刪除）→ 寫入 `cook_logs`。
5. 該菜在本張單內標示「✓ 已做」（依 `cook_logs` 判斷）。調味料不扣。

### 5.10 待買清單
- **範圍**：最近一張點餐單（進行中，或剛結束的那張）中：未確認時為「候選菜」（`pick`＝被至少一人點過；`fixed`＝廚師選的加上至少一人加點的）；已確認時為 `final_menu`；且尚未做的菜（尚無對應 `cook_logs`）。
- **計算**（純函式 `lib/shopping.ts`，需單元測試）：
  - 非調味料：把各道菜的所需數量**依食材加總**（每道菜在一張單內只煮一次，不乘點餐人數）；與該食材全部有效批次的庫存總和比較，差額 `> 0` 才列入，顯示「需 X・庫存 Y・買 Z」並列出用在哪些菜。
  - 調味料：沒有任何有效批次才列入，顯示「要買」，不帶數量。
- **即時**：隨訂單與庫存變動重算（Realtime）。買回來入庫後，該項自動消失；沒有手動勾選狀態。
- 每列有「買好了・入庫」，導向 `/chef/inventory/new?ingredient_id=…` 並預選該食材。
- 「複製清單」把待買項目輸出為純文字（每行「品名 數量單位」，調味料只寫品名），供貼到備忘錄或 LINE。
- 清單為空時顯示「目前不用買東西」。

### 5.11 吃完回饋
- **入口**：用餐者在 `/order` 的「今日菜單確定了」狀態看到「留下回饋」，進入 `/feedback`。僅限**最近一張已結束的單**；開了新單後舊單的回饋入口消失。
- **內容**：頁面列出她在那張單吃過的每道菜（`pick`＝她點過的；`fixed`＝菜單內全部），每道有「評分」（§5.12）與一個多行文字框（1–500 字）。兩者都是選填；只評分、只留文字、兩者都有，皆可。都沒填的菜不建立任何紀錄。可一次送出多道。
- **修改**：文字回饋在廚師標為已處理前可修改或刪除，之後鎖定。評分不鎖定，在「最近一張已結束的單」有效期間內都能改。
- **廚師端**：
  - `/chef/feedback`：分「未處理／已處理」，同一道菜的回饋合併顯示（誰、該人的評分、內容、時間）。每組有「去修改食譜」（導向該食譜編輯頁）與「標為已處理」。
  - 首頁顯示「N 則用餐回饋待處理」入口（有未處理時才顯示）。
  - 食譜編輯頁頂端：該食譜有未處理回饋時顯示橫幅，列出內容，並有「改好了，標為已處理」。
- 回饋以 `recipe_id` 關聯；食譜被停用後，回饋仍可在 `/chef/feedback` 讀取（用 `recipe_name`），「去修改食譜」改為不可點。
- 新回饋**不推播**廚師，廚師在 App 內以 Realtime 看到。

### 5.12 評分
- **分數**：0 到 5 分，以 0.5 為單位（共 11 個值）。0 分是有效分數，與「未評分」不同。
- **輸入**：5 顆星可點選（點星星的左半邊為半顆），另有「−／＋」每次增減 0.5 分，確保手機上也能精準調整。可清除回未評分。
- **平均**：某食譜所有 `ratings.score` 的算術平均，四捨五入到小數 1 位，並附評分人數。跨所有歷史的單累計。
- **顯示位置**：用餐者的 `/order` 菜單卡、廚師的食譜列表與食譜編輯頁（常駐）、廚師回饋頁（每則回饋旁顯示該人的分數）。沒有評分時顯示「尚無評分」。
- 評分數字不改變菜單順序，也不用於篩選或排序（MVP 不做）。

---

## 6. Edge Functions（Supabase，Deno）

除 `notify-chef`（§6.4，由用餐者呼叫）外，函式都必須：驗證 JWT → 確認呼叫者 `role = chef`，否則回 403。`open-order`、`cancel-order`、`send-test-push` 只推給用餐者裝置；只有 `notify-chef` 推給廚師裝置。

### 6.1 `open-order`
**輸入**：`{ mode: 'pick'|'fixed', menu: [{ recipe_id, name, description, category, short, uses_expiring, chef_pick }] }`（兩種模式 menu 都含所有啟用中的食譜；`fixed` 時至少 1 道 `chef_pick = true`，否則回 400）
**流程**：
1. 關閉所有進行中的單（`closed_at = now()`，`final_menu` 維持 null）。
2. 建立新單，寫入 `menu_snapshot`。
3. 讀取所有 `role = diner` 的 `push_subscriptions`，以 Web Push 發送。
4. 回應 404 / 410 的訂閱即刪除；成功者更新 `last_success_at`。

**回傳**：`{ session_id, sent, failed }`

**推播 payload**：
```json
`pick`：{ "title": "這餐想吃什麼？", "body": "點開看看今天的菜單", "url": "/order", "tag": "open-order" }
`fixed`：{ "title": "今天吃什麼", "body": "廚師決定好了，也可以加點", "url": "/order", "tag": "open-order" }
```

### 6.3 `cancel-order`
**輸入**：`{ session_id }`
**流程**：
1. 呼叫 Postgres 函式 `cancel_order(p_session)`（只給 service_role），單一交易內：單存在 → 是最近一張單 → 已確認（`final_menu` 不為 null）且還沒取消 → 沒有任何 `cook_logs` → 刪除這張單的 `feedbacks` 與 `ratings` → 寫入 `cancelled_at = now()`。
2. 推播給所有用餐者裝置（規則同 §6.1 的 3、4）。推播失敗不影響取消結果。

**錯誤**：找不到單回 404；不能取消（不是最近一張、還沒確認、已取消、已有菜做好了）回 409。
**回傳**：`{ sent, failed }`

**推播 payload**（`tag` 與開單相同，取代還留在通知中心的開單通知）：
```json
{ "title": "這餐取消了", "body": "廚師會重新開單，到時候再點一次", "url": "/order", "tag": "open-order" }
```

### 6.4 `notify-chef`（D20）
**呼叫者**：用餐者。驗證 JWT → 確認 `role = diner`，否則 403。前端在 `submit_my_order` 成功後呼叫；推播失敗不影響點餐結果，前端不提示。
**輸入**：`{ session_id }`
**流程**：
1. 單存在、是最近一張、`closed_at is null`；否則回 409（不推播）。
2. 讀取該單的 `order_items`、`order_skips` 與所有 `role = diner` 的 `profiles`，組出回覆摘要。
3. 讀取所有 `role = chef` 的 `push_subscriptions` 發送（廚師沒開通知就 `sent = 0`，不算錯誤）；回應 404 / 410 的訂閱即刪除，成功者更新 `last_success_at`。

**回傳**：`{ sent, failed }`

**推播 payload**（`tag` 固定，新的一則取代通知中心裡舊的那則）：
```json
{ "title": "家人回覆 2／3", "body": "老婆加點 1 道・媽媽不加點", "url": "/chef/orders", "tag": "order-replies" }
```
`body` 只列已回覆的人，依最後送出時間先後以「・」連接；`pick` 用「點了 N 道」「這餐不點」，`fixed` 用「加點 N 道」「不加點」。

### 6.2 `send-test-push`
**輸入**：`{ user_id? }`；發送固定測試內容給指定用餐者（未指定則全部）。用於里程碑 0 與「設定」頁的推播測試。

**Secrets**：`VAPID_PUBLIC_KEY`、`VAPID_PRIVATE_KEY`、`VAPID_SUBJECT`。私鑰只存在 Edge Function secrets，**絕不進前端或 repo**。

---

## 7. PWA 與 iOS 推播規格

**Manifest**：`name: 家裡點餐`、`short_name: 點餐`、`display: standalone`、`start_url: /`、`lang: zh-TW`；圖示 192、512（含 maskable），另附 `apple-touch-icon` 180。`<meta name="viewport" content="..., viewport-fit=cover">`，並以 `env(safe-area-inset-*)` 處理瀏海與底部列。

**Service Worker**（`src/sw.ts`，`vite-plugin-pwa` 的 `injectManifest` 模式）：
- `push` 事件：**每次都必須呼叫 `showNotification`**。iOS 對「收到推播卻不顯示通知」的 App 會撤銷推播權限。
- `notificationclick`：聚焦既有視窗，否則開啟 payload 的 `url`。
- 預先快取靜態資源；**API 請求不快取**（資料以 TanStack Query 為準）。

**流程（用餐者）**
1. 開啟 App → 偵測是否為 standalone：`navigator.standalone === true || matchMedia('(display-mode: standalone)').matches`。
2. 非 standalone 且身分為 diner → 顯示 `/install` 引導（「請點分享 → 加入主畫面」），不進入主功能。廚師不受此限，可在瀏覽器使用。
3. 登入後若尚未授權 → `/enable-push`，以**使用者點擊按鈕**觸發 `Notification.requestPermission()`（iOS 要求使用者手勢）→ `pushManager.subscribe({ applicationServerKey })` → upsert 到 `push_subscriptions`。
4. **每次開啟 App** 都檢查並同步訂閱：權限已授予但訂閱消失或過期，就重新訂閱並 upsert。
5. 權限被拒時，顯示如何到「設定 → 通知」重新開啟的說明。

**流程（廚師，D20，選用）**
1. `/chef/settings` 的「我的通知」區顯示「家人回覆時通知我」與狀態（「尚未開啟」／「通知已開啟」）。
2. 由**使用者點擊**「開啟通知」觸發 `Notification.requestPermission()` → `pushManager.subscribe` → upsert 到 `push_subscriptions`（同用餐者流程 3）。已開啟後，用餐者流程 4 的「每次開啟 App 同步訂閱」同樣適用。
3. iPhone 必須以主畫面 App 開啟才能開啟通知；在瀏覽器中時，按鈕改為說明「要先加入主畫面才能收通知」，不阻擋其他功能（廚師仍不受 `/install` 限制）。權限被拒時顯示同用餐者流程 5 的說明。

**備案**：若里程碑 0 驗證 iOS 推播不穩，改以 LINE 或 Email 為補充通道。**此備案不在 MVP 範圍**，僅在驗證失敗時另行討論。

---

## 8. 頁面清單與路由

### 共用
| 路由 | 說明 |
|---|---|
| `/login` | 輸入 email → 輸入 6 位數驗證碼 |
| `/install` | 非 standalone 的 diner 看到的「加入主畫面」引導 |
| `/enable-push` | 開啟通知的引導頁（diner） |

登入後依 role 導向：chef → `/chef`，diner → `/order`。

### 廚師端（底部分頁列：首頁／冰箱／食譜／訂單／設定）
| 路由 | 說明 |
|---|---|
| `/chef/start` | 請家人點餐：選模式（我來決定菜單／讓家人點）；`fixed` 時勾選今日主菜單；底部「通知家人今日菜單」或「通知家人點餐」。從首頁大按鈕進入，不在底部分頁列 |
| `/chef` | 首頁：「請家人點餐」大按鈕（進入 `/chef/start`）、進行中單的摘要（含「待買 N 項」入口）、未處理回饋入口、即將到期清單（前 5 項） |
| `/chef/inventory` | 庫存列表：搜尋、分類篩選、依到期狀態上色與排序（過期 → 即將到期 → 正常） |
| `/chef/inventory/new` | 入庫：預設清單選品項（頂端搜尋框與分類篩選：全部＋七種食材分類；「全部」依分類分組顯示；選好後收成一行「已選：品項［編輯品項］［換一個］」，數量與日期卡片不另列品項標題）→ 數量 → 期限自動帶入可改 |
| `/chef/inventory/:id` | 編輯／刪除批次 |
| `/chef/recipes` | 食譜列表，每項顯示「可做」或「缺：xxx」；頂端有搜尋框、分類篩選列與「全部／可做／缺料」切換 |
| `/chef/recipes/new`、`/chef/recipes/:id` | 食譜編輯：名稱、說明、分類（七選一，單選）；主要食材（已選標籤含數量＋進入選擇頁）；調味料（已選標籤＋進入選擇頁）；備料（分步清單）；做法（分步清單）；影片連結（選填，有填時顯示「看做菜影片」按鈕，新視窗開啟）；該食譜有未處理回饋時，頁面頂端顯示回饋橫幅 |
| `/chef/recipes/:id/ingredients` | 主要食材選擇頁：搜尋、篩選（全部／已選／各分類）、勾選；勾選後該列展開數量步進器（必填且 > 0），每項標示目前庫存。底部「完成」 |
| `/chef/recipes/:id/seasonings` | 調味料選擇頁：搜尋、篩選（全部／已選）、勾選，每項標示冰箱有／沒有，底部「完成」。也可作為編輯頁內的全頁選擇器實作，不另外存資料 |
| `/chef/orders` | 兩個分頁：**訂單**（確認前的「家人回覆」卡片、目前單的彙總、食材不足的菜標示「缺料：…」、確認後的「做好了」、「確認今日菜單」、確認後還沒做任何一道時的「取消這張單」、點菜名看食譜）與 **待買**（§5.10，分頁標籤帶待買項目數） |
| `/chef/orders/recipes/:id` | 看食譜（唯讀，D21、§5.8）：菜名、分類、評分、說明、影片、主要食材（缺的標「缺 N」）、調味料（沒有的標「沒有」）、備料、做法；右上「編輯」。從訂單頁菜卡進入，不在底部分頁列 |
| `/chef/feedback` | 用餐回饋清單（§5.11）。從首頁進入，不在底部分頁列 |
| `/chef/settings` | 我的通知（家人回覆時通知我，D20）、用餐者名單（白名單）、各人推播裝置狀態、推播測試、登出 |

「做好了」的扣除確認是 `/chef/orders` 內的底部面板，不另立路由。

### 用餐者端
| 路由 | 說明 |
|---|---|
| `/order` | 菜單與加點區都有分類篩選列（§5.6.1）。依單的 `mode` 顯示：`fixed` 為「今日菜單（唯讀）＋加點區」；`pick` 為下列三種狀態：① 尚未開單（空狀態；最近一張單被廚師取消時也是這個畫面）② 進行中（菜單多選、他人已點、送出／更新；每道菜顯示「建議優先吃」標籤與平均評分；食材不足的菜帶標示；沒勾任何菜時可按「這餐不點」，`fixed` 為「不加點，就吃這些」；送出後顯示等待確認畫面，可返回修改，§5.7）③ 已結束（顯示她點的菜與「留下回饋」） |
| `/feedback` | 吃完評分與回饋：她在最近一張已結束的單點過的每道菜各有星星評分與一個文字框，送出後文字可修改至廚師處理前、評分可修改至有新單為止 |

---

## 9. 里程碑與驗收條件

> **每個里程碑完成後 Claude Code 必須停下，回報驗收結果，等待廚師確認才進入下一個。**

### M0：推播原型（風險最高，最先驗證）
**範圍**：Vite 專案骨架、PWA 設定、Supabase 專案與 `profiles`／`allowed_emails`／`push_subscriptions`、Email OTP 登入、`/install`、`/enable-push`、`send-test-push`、`/chef/settings` 的推播測試按鈕。
**驗收**
- [ ] 老婆的 iPhone 以主畫面 App 開啟，OTP 登入成功
- [ ] 按下「開啟通知」後，`push_subscriptions` 出現她的裝置
- [ ] 廚師按「推播測試」，她的手機在 App 關閉時 5 秒內跳出通知
- [ ] 點擊通知可開啟 App
- [ ] 非白名單 email 無法登入
- [ ] 關掉 App 後隔天仍能收到通知（驗證訂閱未失效）

### M1：冰箱庫存
**範圍**：`ingredients` seed、`inventory_items` CRUD、到期顏色、首頁「即將到期」清單。
**驗收**
- [ ] 以預設清單入庫，期限依預設天數自動帶入並可修改
- [ ] 過期、3 天內、正常三種顏色正確（含邊界：今天到期為橘、昨天到期為紅）
- [ ] 列表依到期狀態排序
- [ ] `lib/expiry.ts` 有單元測試

### M2：食譜與動態菜單
**範圍**：`recipes`／`recipe_ingredients` CRUD、`lib/makeable.ts`、食譜列表「可做／缺料」、`uses_expiring` 標記、一次性食譜匯入腳本（§12）。
**驗收**
- [ ] 建立「三杯雞胸肉」並綁定食材，庫存足夠時顯示「可做」
- [ ] 庫存不足、食材已過期、缺調味料，三種情況都顯示「不可做」並列出缺什麼
- [ ] 調味料只做有／沒有，不比較數量
- [ ] 同食材多批次會合併計算
- [ ] `lib/makeable.ts` 有單元測試涵蓋上述情境
- [ ] 匯入腳本（§12）：以 `docs/recipes.import.example.json` 試跑，列出將新增的食譜與食材，**不寫入**；加 `--apply` 才寫入；重跑一次不會產生重複食譜
- [ ] 匯入腳本遇到格式錯誤（食材名稱對不到、非調味料沒數量、調味料帶數量）時整批拒絕並指出是哪一道菜哪一行

### M3：點餐、即時訂單、扣庫存
**範圍**：`open-order`、`/order`、`/chef/orders`（訂單與待買兩個分頁）、Realtime、`confirm_cook`、`lib/fefo.ts`、`lib/shopping.ts`、`confirm_menu`（確認今日菜單）。
**驗收**
- [ ] 按「請家人點餐」，她的手機收到推播；點開進入 `/order`
- [ ] 菜單等於按下當下所有啟用中的食譜快照（含「食材不足」標記），之後庫存變動不影響這張單的菜單
- [ ] 她多選送出後，廚師訂單頁**不重新整理**就出現，且依菜色彙總
- [ ] 她在廚師確認前可修改；確認後即時變成「今日菜單確定了」且無法再改
- [ ] 有進行中的單時再次發起，會先跳確認；確認後舊單自動結束
- [ ] 食材不足的菜在她的菜單上帶「食材不足」標示，仍可點選送出
- [ ] 用了快到期食材的菜，在她和廚師的菜單上都顯示「建議優先吃」，並排在同組前面
- [ ] 沒有任何啟用中的食譜時，「請家人點餐」被阻擋並提示
- [ ] 分類：食譜可設定七個分類之一；`/chef/start`、`/order`（含加點區）、食譜列表都能依分類篩選；切換分類不會清掉已選，且各分類膠囊顯示該分類已選數量
- [ ] 確認前訂單頁沒有「做好了」；按「確認今日菜單」開面板，候選菜預設全選（主菜單＋家人點的），可取消，至少 1 道才能確認
- [ ] 確認後點餐立即結束，家人頁面即時顯示最終菜單與「這次沒做」；`confirm_menu` 拒絕不在候選內的 recipe_id
- [ ] 確認後只有最終菜單的菜可「做好了」；被取消的菜出現在「這次不做」；待買清單改以最終菜單計算
- [ ] 開新單強制結束舊單（未經確認）時不會出錯，回饋仍以舊規則判定
- [ ] 模式：`/chef/start` 可切換「我來決定菜單／讓家人點」；`fixed` 未勾選任何菜時按鈕不可按
- [ ] `fixed`：家人收到推播，`/order` 上半是廚師選的菜（唯讀），下半可加點其餘菜色；對 `chef_pick` 的菜寫入 `order_items` 會被資料庫擋下
- [ ] `fixed`：廚師訂單頁上半是所選菜、下半是家人加點；缺料標示、「做好了」可用；缺料的主菜單與加點菜都進待買清單
- [ ] `fixed` 單結束後，家人可對主菜單的菜與自己加點的菜留下回饋與評分
- [ ] 她點了食材不足的菜後，廚師訂單頁該菜標示缺料，「待買」分頁出現缺少的食材與用在哪些菜
- [ ] 待買清單：同一食材被多道菜使用時數量正確加總並扣掉庫存；調味料只顯示「要買」；入庫後該項即時消失
- [ ] 「複製清單」可貼出純文字
- [ ] 食材不足時按「做好了」，預填為全部庫存並標示差額，確認後庫存歸零而不為負
- [ ] `lib/shopping.ts` 與 `missingFor` 有單元測試（跨菜加總、庫存足夠、調味料、已做過的菜不計入）
- [ ] 「做好了」預填的扣除量依 FEFO，可微調；確認後庫存正確減少，歸零批次消失，調味料不被扣
- [ ] `lib/fefo.ts` 有單元測試（含跨批次、不足量）

### M4：吃完回饋
**範圍**：`feedbacks`、`ratings` 表與 RLS、`get_recipe_ratings`、`/feedback`、`/chef/feedback`、首頁入口、食譜編輯頁橫幅。
**驗收**
- [ ] 單結束後，她在 `/order` 看到「留下回饋」，進入後只列出最終菜單內的菜（其中包含她沒點但廚師決定要做的）
- [ ] 送出後廚師端 `/chef/feedback` 不重新整理就出現；首頁顯示待處理數量
- [ ] 她在廚師標為已處理前可修改、刪除；之後無法修改
- [ ] 開了新單後，舊單的回饋入口消失；她無法對沒點過的菜、或舊單送出回饋
- [ ] 「去修改食譜」開啟對應食譜；該食譜編輯頁頂端顯示橫幅，「改好了」可標為已處理
- [ ] 只有廚師看得到全部文字回饋；其他用餐者看不到彼此的回饋
- [ ] 評分可選 0、0.5、1 … 5 分共 11 個值；0 分與未評分被正確區分；不能存入 0.3 之類的值（資料庫 check 擋下）
- [ ] 平均分數正確（四捨五入到 1 位）並附人數；用餐者菜單、廚師食譜列表與編輯頁都顯示；沒有評分顯示「尚無評分」
- [ ] 用餐者無法讀到別人的個別分數，只能取得平均
- [ ] 廚師把文字回饋標為已處理後，她仍可修改評分
- [ ] 只評分不留文字也能送出，且不會在廚師的回饋頁產生空白文字項目

### 追加 A：做菜影片連結（D18）
**範圍**：`recipes.video_url`、`save_recipe` 多一個參數、食譜編輯頁的連結欄位與按鈕、匯入格式的 `video_url`。
**驗收**
- [ ] 食譜編輯頁可填、改、清空影片連結；有填時顯示「看做菜影片」，點了以新視窗開啟該網址
- [ ] 不是 `http://` 或 `https://` 開頭的網址存不進去（前端提示＋資料庫 check 擋下）
- [ ] 用餐者端任何畫面都看不到影片連結；菜單快照不含此欄位
- [ ] 匯入檔的 `video_url` 會寫入；格式不對時整批拒絕並指出第幾道菜
- [ ] 舊的食譜（沒有影片連結）照常顯示與儲存

### 追加 B：備料與做法分段
**範圍**：`recipes.prep_steps`、`save_recipe` 多一個參數、食譜編輯頁「備料」區、匯入格式的 `prep_steps`。
**驗收**
- [ ] 食譜編輯頁在「做法」上方有「備料」區，可新增、修改、刪除步驟，兩段各自編號
- [ ] 存檔後重新打開，備料與做法內容、順序不變；空白步驟不會存進去
- [ ] 舊的食譜（沒有備料）照常顯示與儲存，原本的步驟留在「做法」
- [ ] 匯入檔的 `prep_steps` 會寫入；格式不對時整批拒絕並指出第幾道菜

### 追加 C：入庫頁分類篩選
**範圍**：`/chef/inventory/new` 的品項選擇加搜尋框與分類篩選（沿用食譜選擇頁的 `SearchInput`、`FilterChips`）。
**驗收**
- [ ] 分類列為「全部＋肉類／海鮮／蛋奶／蔬菜／主食／調味料／其他」，點分類只顯示該分類的品項
- [ ] 「全部」時依分類分組，每組有分類標題
- [ ] 搜尋框可依名稱篩選，與分類篩選同時作用；沒有符合時顯示提示，「新增品項」帶入搜尋字
- [ ] 從待買清單「買好了・入庫」進來時，分類預設為該食材的分類，已選品項不用捲很遠就看得到
- [ ] 選好品項後，品項清單收成一行（品項名、分類・單位、「編輯品項」、「換一個」），數量與日期直接出現在下方；從待買清單進來時一開始就是收起的
- [ ] 按「換一個」重新展開清單，停在目前品項的分類；改選別的品項後再次收起，數量與期限重新帶入

### 追加 E：取消整張單（D19）
**範圍**：`order_sessions.cancelled_at`、Postgres 函式 `cancel_order`、Edge Function `cancel-order`、訂單頁的「取消這張單」與確認面板；`confirm_cook` 與回饋／評分資格排除已取消的單。
**驗收**
- [ ] 確認今日菜單之後、還沒做任何一道時，訂單頁最下方有「取消這張單」；確認前、或已有一道做好了，都沒有這個按鈕
- [ ] 按下先跳確認面板；按「先不要」什麼都不變
- [ ] 確認取消後，廚師訂單頁、首頁、待買清單都回到「還沒有點餐單」，可以再按「請家人點餐」重來
- [ ] 家人的手機收到「這餐取消了」推播；`/order` 不用重新整理就變成「廚師還沒開單」，回饋入口消失，上一張單不會重新出現
- [ ] 取消前家人已留下的回饋與評分被刪除，不計入平均分數
- [ ] 資料庫擋下：已有菜做好了、還沒確認、不是最近一張、已取消的單都不能取消；已取消的單不能「做好了」、不能回饋或評分

### 追加 D：家人點完後的等待確認畫面（§5.7）
**範圍**：`/order` 進行中、自己已點時的等待畫面；`pick` 與 `fixed` 共用。
**驗收**
- [ ] 送出點餐（或加點）後，畫面切換為「點好了，等廚師確認」，列出自己點的菜；`fixed` 另列廚師決定的菜
- [ ] 重新整理或重開 App，只要自己有點、單還沒結束，仍停在等待畫面
- [ ] 按「修改點餐」回到菜單，原本的選擇都還勾著；按「返回」不改直接回等待畫面；更新送出後回到等待畫面
- [ ] 把自己點的全部取消並送出，回到「還沒點」的菜單（追加 F 起改為：成為「不點」，見追加 F）
- [ ] 廚師按「確認今日菜單」後，不用重新整理就切換為「今日菜單確定了」

### 追加 F：家人回覆與通知廚師（D20）
**範圍**：`order_skips` 表與 RLS、`submit_my_order`、Edge Function `notify-chef`、`push_subscriptions` 開放廚師寫自己的、`/order` 的「這餐不點／不加點」與等待畫面、訂單頁「家人回覆」卡片、`/chef/settings`「我的通知」。
**驗收**
- [ ] `pick`：沒勾任何菜時底部是「這餐不點」（白底綠框）；勾了菜變「送出點餐（N 道）」；全部取消勾選又變回「這餐不點」
- [ ] `fixed`：沒勾任何加點時底部是「不加點，就吃這些」；勾了變「送出加點（N 道）」
- [ ] 按「這餐不點／不加點」後切到等待畫面（「好，這餐不點」／「好，就吃這些」）；重開 App 仍停在等待畫面；「我想點餐／我想加點」回到菜單
- [ ] 已點的人把菜全部取消後送出，變成「不點」；不點的人勾菜送出，變成「有點」。資料庫裡同一人同一張單不會同時有 `order_items` 與 `order_skips`
- [ ] 廚師訂單頁確認前有「家人回覆 N／M 人」卡片，每人顯示「點了／加點 N 道」「這餐不點／不加點」「還沒回」；家人送出後不用重新整理就更新；確認後卡片消失
- [ ] 不等所有人回覆也能按「確認今日菜單」；「不點」不影響候選菜、待買清單與回饋資格
- [ ] 廚師在 `/chef/settings` 按「開啟通知」後，`push_subscriptions` 出現廚師的裝置；在瀏覽器（非主畫面 App）的 iPhone 上看到「要先加入主畫面」說明
- [ ] 家人送出（含修改、不點）後，廚師手機 5 秒內收到「家人回覆 N／M」推播，內容列出已回覆的人；連續多人回覆時通知中心只留最新一則；點通知開啟 `/chef/orders`
- [ ] 廚師沒開通知時，家人送出照常成功、不出現錯誤
- [ ] 開單、取消單、推播測試仍只推給用餐者，廚師手機不會收到
- [ ] 資料庫擋下：用餐者讀不到別人的 `order_skips`；單結束後不能再寫 `order_skips`；廚師呼叫 `notify-chef` 回 403；單已結束時 `notify-chef` 回 409 且不推播

### 追加 G：訂單頁看食譜（D21）
**範圍**：`/chef/orders` 菜卡的菜名連結、唯讀食譜頁 `/chef/orders/recipes/:id`、從唯讀頁進入編輯頁後的返回路徑。不改資料表、RLS、Edge Function。
**驗收**
- [ ] 訂單分頁確認前（兩種模式）、確認後的最終菜單與「這次不做」，每道菜的菜名區都能點進食譜頁，菜名旁有「›」
- [ ] 點「做好了」照常開扣除面板，不會跳到食譜頁
- [ ] 食譜頁顯示菜名、分類、評分、說明、主要食材與數量、調味料、備料、做法，沒有任何可以修改的欄位
- [ ] 有影片網址才出現「看做菜影片」，點了以新視窗開啟
- [ ] 主要食材庫存不夠時標「缺 N 單位」（數字與待買清單同一套算法，過期批次不算）；調味料沒有時標「沒有」；夠的不另外標示
- [ ] 入庫後回到食譜頁，缺料標示跟著消失
- [ ] 沒有備料或做法時顯示「沒有寫備料」「沒有寫做法」
- [ ] 停用的食譜照樣看得到，並標示「這道食譜已停用」；網址裡的 id 不存在時顯示「找不到這道食譜」
- [ ] 按返回回到訂單頁的「訂單」分頁
- [ ] 按「編輯」進入編輯頁；在那裡按返回或儲存，都回到唯讀頁，且顯示剛存的內容
- [ ] 用餐者進不了這個路由（被導回自己的首頁）

---

## 10. 明確排除（不要做）

條碼掃描、分類的自訂／新增／刪除／多重分類、`fixed` 模式下家人更動或否決主菜單、單內混用兩種模式、拍照辨識、營養計算、食譜網路爬取、多家庭支援、社群功能、單位換算、訂單狀態流程（D16 的確認只是開／關加最終名單；D19 的取消只是一個時間戳）、點餐當下的備註、單道菜份數、用餐者看庫存或缺哪些食材、家人回覆（D20）以外的廚師端推播（其餘一律由廚師以 Realtime 在 App 內看）、用餐者看到別人選了「不點」、回饋的照片／廚師回覆、評分的排序與篩選、評分的文字標籤、回饋的推播、待買清單的價格與店家、自動下單購買、深色模式、多語系。

---

## 11. 假設與待確認

- 菜單快照中的 `description` 取自食譜「說明」欄位；沒有圖片。
- 食譜編輯頁的主要食材區與調味料區採同一套邏輯：只顯示「已選標籤」（主要食材標籤含數量，如「雞胸肉 300 g」），選擇與填寫數量一律在各自的選擇頁完成。
- 食譜編輯頁的調味料區只顯示「已選標籤」（預設顯示前 5 個，其餘折疊為「還有 N 項」），選擇一律在搜尋面板內完成，避免調味料多時撐長版面。
- 備料與做法分成兩段，都是分步清單，規則相同；備料放下鍋前的準備（洗、切、醃），做法放開火後的步驟。
- 做法為分步清單：每步一個多行輸入框，可新增、刪除；步數不設上限。拖曳排序不在 MVP，必要時用「上移／下移」另議。
- 食譜刪除採「停用」（`is_active = false`），不實際刪除，避免歷史單遺失名稱。
- 初期單位一律採使用者在食材主檔設定的單位，不做換算；食材主檔的新增／編輯放在入庫頁的「新增品項」流程內；食譜的主要食材／調味料選擇頁搜尋不到時，也可直接新增（共用同一個表單，只建立主檔、不入庫，存好後自動勾選）。
- 待買清單的需求量以「每道菜一張單內只煮一次」計算，不乘點餐人數（與「單道菜份數」被排除一致）。
- 回饋只有文字，不分類、不評分。若之後想快速點選常見項目（太鹹、太淡），另議。
- 食譜被停用時，其未處理回饋仍留在 `/chef/feedback`，不會消失。
- 平均評分跨所有歷史累計。食譜大改後舊評分仍會計入；若之後想「改食譜後重算」，另議。

---

## 12. 初始資料匯入（一次性工具，不是 App 功能）

目的：第一次使用時，把手上現有的食譜一次匯進資料庫，不必逐道手動輸入。**時機在 M2 完成後**（需要食材主檔與食譜表）。

### 12.1 匯入檔格式（`recipes.import.json`）
範例見 `docs/recipes.import.example.json`。

| 欄位 | 說明 |
|---|---|
| `version` | 固定為 `1` |
| `ingredients[]` | **只放資料庫裡還沒有的新食材**：`name`、`category`、`unit`、`is_seasoning`、`default_shelf_life_days`（可省略） |
| `recipes[].name` | 菜名，檔內不可重複 |
| `recipes[].description` | 一句說明，可省略 |
| `recipes[].category` | 分類，必填，須為 肉類／海鮮／蔬菜／蛋豆／飯麵／湯品／其他 其中之一，否則整批拒絕 |
| `recipes[].ingredients[]` | 主要食材：`name`、`quantity`（必填，> 0；單位用食材主檔的單位） |
| `recipes[].seasonings[]` | 調味料名稱字串陣列，**不帶數量** |
| `recipes[].prep_steps[]` | 備料，字串陣列，一步一項，可省略 |
| `recipes[].steps[]` | 做法，字串陣列，一步一項，可為空陣列 |
| `recipes[].video_url` | 做菜影片網址（D18），`http://` 或 `https://` 開頭，可省略 |

### 12.2 規則
- 食材以名稱比對（去頭尾空白、全形半形正規化後完全相同）。名稱對不到資料庫、也沒有在檔內 `ingredients` 宣告，視為錯誤，**不自動猜測或建立**。
- `ingredients[]` 內已存在於資料庫的名稱：略過並回報，不覆寫既有食材。
- `recipes[].ingredients` 只能引用 `is_seasoning = false` 的食材；`seasonings` 只能引用 `is_seasoning = true` 的食材。
- 菜名已存在於資料庫：**略過並回報**，不覆寫。
- 每道食譜原子寫入：食譜本體、食材關聯要嘛全部成功，要嘛都不寫入。
- 預設為**試跑**：只輸出將新增的食材、食譜與將略過的項目；加 `--apply` 才真正寫入。
- 格式錯誤時整批拒絕，錯誤訊息指出第幾道菜與哪個欄位。

### 12.3 執行與安全
- 腳本放在 `scripts/import-recipes.ts`，在廚師的電腦本機執行，使用 `service_role` 金鑰（因為要繞過 RLS 寫入）。
- 金鑰只能從環境變數 `SUPABASE_SERVICE_ROLE_KEY` 讀取，**不得寫進任何檔案、不得 commit、不得放在 `VITE_` 開頭的變數**。
- 腳本不屬於 App，不會被部署，前端不得引用它。
- 匯入檔本身（`recipes.import.json`）含個人食譜，放在 repo 外或加進 `.gitignore`。
