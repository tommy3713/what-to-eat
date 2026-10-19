# CLAUDE.md

本專案是「家庭點餐與冰箱管理 PWA」。**開始任何工作前，先完整讀完 `SPEC.md`。**
設計稿在 `docs/design/`（見該資料夾的 `README.md`），實作時以設計稿的版面與元件為準。
文件優先順序：`SPEC.md`（行為與資料）＞ 本檔（工作規則）＞ 設計稿（版面與樣式）。三者矛盾時停下來問我。

## 你的工作方式（最重要）

1. **一次只做一個里程碑**（M0 → M1 → M2 → M3 → M4，見 `SPEC.md` §9）。完成後逐項對照驗收條件，**停下來回報**，等我確認再繼續。
2. **SPEC 沒寫的功能不做。** 看到「順便加個 X 會更好」的念頭，寫在回報的「建議」欄，不要實作。
3. **有歧義就問**，不要自行假設。尤其是資料表欄位、權限、推播行為。
4. **不要重構與本里程碑無關的程式碼。**
5. **不要擅自新增依賴。** 需要新套件時，先說明理由與替代方案，等我同意。
6. 回報格式：已完成項目、驗收條件勾選結果、未完成或有疑慮的地方、建議。

## 技術棧（已鎖定，不得更換）

| 層面 | 選擇 |
|---|---|
| 前端 | Vite + React + TypeScript（`strict: true`）+ Tailwind CSS |
| 路由 | React Router |
| 資料請求與快取 | TanStack Query |
| PWA | `vite-plugin-pwa`（`injectManifest` 模式，自寫 `src/sw.ts`） |
| 後端 | Supabase：Postgres、Auth（Email OTP）、Realtime、Edge Functions（Deno） |
| 推播 | Web Push（VAPID），在 Edge Function 內發送 |
| 測試 | Vitest（只測純函式邏輯） |
| 部署 | 靜態部署（Vercel 或 Cloudflare Pages） |

**允許的額外依賴**（無須詢問）：`@supabase/supabase-js`、`date-fns`、`clsx`、`zod`、`lucide-react`。其餘一律先問。

## 目錄結構

```
/
├─ CLAUDE.md
├─ SPEC.md
├─ docs/design/            # UI 設計稿匯出
├─ public/                 # 圖示（192、512、maskable、apple-touch-icon 180）
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ routes.tsx           # 路由與 role 守衛
│  ├─ sw.ts                # Service Worker
│  ├─ lib/                 # 純函式與工具（可單元測試）
│  │  ├─ supabase.ts
│  │  ├─ push.ts           # 訂閱與同步
│  │  ├─ standalone.ts     # 偵測是否為主畫面 App
│  │  ├─ expiry.ts         # 到期狀態
│  │  ├─ makeable.ts       # 「現在可做」判定
│  │  ├─ fefo.ts           # 先到期先扣
│  │  ├─ shopping.ts       # 待買清單計算
│  │  └─ categories.ts     # 七種固定菜色分類（唯一定義處）
│  ├─ features/
│  │  ├─ auth/
│  │  ├─ inventory/
│  │  ├─ recipes/
│  │  ├─ orders/             # 含待買清單
│  │  ├─ feedback/
│  │  ├─ push/
│  │  └─ settings/
│  ├─ components/ui/       # 共用 UI 元件（含 CategoryFilter）
│  └─ types/database.ts    # 由 Supabase CLI 產生，不手改
├─ scripts/                # 一次性工具（不屬於 App，不部署），例如 import-recipes.ts
└─ supabase/
   ├─ migrations/          # 所有 schema 變更都走 migration
   ├─ functions/
   │  ├─ open-order/
   │  ├─ send-test-push/
   │  ├─ cancel-order/
   │  └─ notify-chef/        # 家人回覆時推播給廚師（SPEC D20，由用餐者呼叫）
   └─ seed.sql
```

## 架構原則

- **資料庫是笨的儲存層。** 「可做判定」、「到期狀態」、「FEFO 預填」都是 `src/lib/` 的純函式，在前端執行。例外只有 `confirm_cook`（需要交易）與 RLS。
- 純函式**不得**引用 React、Supabase 或 `Date.now()`；日期以參數傳入，才能測試。
- 所有 schema 變更透過 `supabase/migrations/`，不在 Dashboard 手動改。
- 啟用 RLS 的表**不得**為了方便而關閉 RLS 或放寬政策。
- 前端只使用 `anon key`。**`service_role` key 永遠不得出現在前端程式碼。** 唯一例外是 `scripts/` 下在本機執行的一次性腳本（見 `SPEC.md` §12）：金鑰只從環境變數讀取，不得寫進檔案或 commit。

## 不准做的事

- ❌ 不使用 Next.js、Redux、Zustand、任何 UI 元件庫（MUI、Chakra、shadcn 等）。Tailwind 自己刻。
- ❌ 不使用 magic link 登入（iOS 主畫面 App 無法承接）。一律 Email OTP。
- ❌ 不快取 API 請求；Service Worker 只快取靜態資源。
- ❌ `push` 事件處理中**不得**有任何不呼叫 `showNotification` 的路徑（iOS 會撤銷權限）。
- ❌ 不在 `Notification.requestPermission()` 前自動觸發；必須由使用者點擊。
- ❌ 不把 VAPID 私鑰、`.env` 內容寫進程式碼或 commit。提供 `.env.example`。
- ❌ 不實作 `SPEC.md` §10 列的任何排除項目。
- ❌ 不用 `any`、不用 `@ts-ignore`。確實必要時留註解說明原因。
- ❌ 不寫與里程碑無關的 console.log 殘留。
- ❌ 不為了讓測試通過而修改測試的預期值；測試失敗先檢查邏輯。

## 命名與風格

- 檔名：元件 `PascalCase.tsx`；其餘 `kebab-case.ts`（`lib/` 內沿用 SPEC 的 `makeable.ts` 等）。
- 資料庫：`snake_case`。TypeScript 變數與函式：`camelCase`；型別與元件：`PascalCase`。
- 常數：`UPPER_SNAKE_CASE`，集中於 `src/lib/constants.ts`（例如 `EXPIRY_WARN_DAYS = 3`）。
- UI 文案一律**繁體中文**，語氣簡短口語。
- 日期一律以 Asia/Taipei 的本地日期計算，資料庫存 `date` 型別。
- 元件保持小而單一用途；單檔超過約 200 行就考慮拆分。
- 每個資料請求用 TanStack Query 的 hook 包裝，放在對應 `features/<name>/` 內。

## UI 原則

- **手機優先**，主要尺寸 390px 寬。廚師端另需在桌面瀏覽器可用，但不需特別優化。
- 點擊區域至少 44×44px。
- 以 `env(safe-area-inset-*)` 處理 iPhone 瀏海與底部列。
- 狀態必須完整：載入中、空狀態、錯誤、成功，每個畫面都要有。
- 到期顏色語意固定：紅＝已過期、橘＝3 天內、綠＝正常。**不得單靠顏色**傳達資訊，旁邊要有文字（例：「剩 2 天」）。主色（鼠尾草綠）與「正常」綠色相近，更不能只靠顏色區分。

### 色彩（鼠尾草綠主題）

在 `tailwind.config` 以**語意 token** 定義，元件內不得寫死 hex：

| token | 值 | 用途 |
|---|---|---|
| `primary` | #2F5D50 | 主要按鈕、選取狀態、步驟編號圓點（上面一律白字） |
| `primary-pressed` | #284F44 | 主要按鈕按下態 |
| `primary-tint` | #E3ECE8 | 淡綠底（選取背景、提示區） |
| `accent` | #E9B44C | 重點行動（「請家人點餐」、導覽列目前頁籤底色），上面用深色字 #1B2421 |
| `bg` | #F4F6F1 | 頁面背景 |
| `surface` | #FFFFFF | 卡片、導覽列 |
| `border` | #E4E7E0 | 分隔線、卡片邊框 |
| `text` | #1B2421 | 主要文字與圖示 |
| `muted` | #5E6B64 | 次要文字 |
| `chip` | #F0F2EC | 標籤底色 |
| `soft` | #E9ECE5 | 次要按鈕底色（例：登出）、中性提示框底色 |
| `divider` | #EEF0EA | 卡片內部的分隔線（清單列之間） |

狀態色不變：紅 #C23B3B／#FDECEC／#A12626、橘 #D9731A／#FFF1DF／#8A4A00、綠 #2E8B57／#E6F4EC／#1C6B41（點／底／字）。
設計稿以 Design Artifact 為準；顏色有疑問時問我，不要自行調整。

## 開單模式

`order_sessions.mode` 為 `pick`（讓家人點）或 `fixed`（廚師決定菜單，家人唯讀）。**兩種模式的差異只在：誰決定主菜單。** `fixed` 的主菜單（`chef_pick`）家人唯讀，其餘菜色家人仍可加點（`order_items` 只能寫非 `chef_pick` 的菜）。快照、待買清單、做好了、回饋、評分、推播都共用同一套程式，不得為 `fixed` 另寫一份。**最終菜單**：家人點完後由廚師「確認今日菜單」（`confirm_menu`，SPEC D16），確認同時結束點餐並寫入 `final_menu`；確認前不能「做好了」。回饋／評分資格以 `final_menu` 為準。確認後、還沒做任何一道前可取消整張單（D19，只記 `cancelled_at`，取消的單兩端都當作還沒開單）。不要新增其他訂單狀態。細節見 SPEC D15、D16、§5.6–5.8。

## 菜色分類

每道食譜單一分類，固定七種（肉類／海鮮／蔬菜／蛋豆／飯麵／湯品／其他），定義在 `src/lib/categories.ts` 一處，資料庫以 check constraint 對應；不做分類管理介面。所有菜單類畫面共用同一個 `CategoryFilter` 元件，不得各自實作。細節見 SPEC D17、§5.6.1。

## 測試

- 純函式（`expiry`、`makeable`、`fefo`、`shopping`）必須有 Vitest 單元測試，涵蓋 `SPEC.md` 驗收條件列出的情境與邊界。
- 不寫 UI 元件測試與 E2E。UI 驗收由我在真機上手動進行。

## 常用指令

```bash
npm run dev            # 開發伺服器
npm run build          # 建置
npm run test           # Vitest
npm run typecheck      # tsc --noEmit
supabase start         # 本機 Supabase
supabase db push       # 套用 migration
supabase gen types typescript --local > src/types/database.ts
supabase functions deploy open-order
```

交付前必須通過：`npm run typecheck` 與 `npm run test`。

## 環境變數

前端（`.env`，附 `.env.example`）：
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_VAPID_PUBLIC_KEY=
```

Edge Function secrets（用 `supabase secrets set`，**不進 repo**）：
```
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:...
```

僅供 `scripts/` 本機使用（只放在自己的 shell 環境，**不進 repo、不放進 `.env.example` 的值、不加 `VITE_` 前綴**）：
```
SUPABASE_SERVICE_ROLE_KEY=
```
