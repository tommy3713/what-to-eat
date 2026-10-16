# 環境建置與 M0 真機驗收步驟

> 這份只寫一次性的設定。金鑰一律放在 `.env`、Vercel 環境變數或 `supabase secrets`，不要寫進 repo。

## 1. Supabase 專案

1. 在 Supabase 建立專案（區域建議選 Tokyo 或 Singapore）。
2. 安裝 CLI 並連結專案：
   ```bash
   brew install supabase/tap/supabase
   supabase init            # 只會產生 supabase/config.toml；問到 Deno 設定可選 No
   supabase login
   supabase link --project-ref <你的 project ref>
   supabase db push --include-seed   # 套用 supabase/migrations/ 與預設食材 seed.sql（可重複執行）
   supabase gen types typescript --linked > src/types/database.ts
   ```
3. 在 Dashboard 的 SQL Editor 寫入白名單（email 一律小寫）：
   ```sql
   insert into allowed_emails (email, display_name, role) values
     ('<廚師 email>', '<廚師名字>', 'chef'),
     ('<老婆 email>', '老婆', 'diner');
   ```

## 2. Auth 設定（登入用的 Email 驗證碼）

**為什麼要做這一步**：App 登入的方式是「輸入 email → 收信拿到 6 位數字 → 在 App 裡輸入」。Supabase 預設寄出的是「點連結登入」的信（magic link），而且只會寄給你自己。這一步要改三件事：

1. 確認 Email 登入有開，驗證碼長度設為 6 位
2. 把信的內容改成「顯示 6 位數字」，不要放連結
3. 設定自己的寄信服務（SMTP），老婆才收得到信

以下都在 Supabase Dashboard 操作：進入你的專案 → 左側選單最下面幾個圖示中的 **Authentication**（人像圖示）。
（Supabase 介面偶爾會改版，找不到某個選項時，用 Dashboard 上方的搜尋框搜選項名稱。）

### 2-1 開啟 Email 登入、設定驗證碼長度

1. Authentication 左側選 **Sign In / Providers**（舊版介面叫 **Providers**）。
2. 在清單中點 **Email**，展開設定。
3. 確認以下設定：
   | 選項 | 設定 | 說明 |
   |---|---|---|
   | Enable Email provider | **開** | 允許用 email 登入 |
   | Confirm email | 開（預設） | 保持預設即可；輸入驗證碼本身就完成 email 確認 |
   | Email OTP Expiration | 3600（預設） | 驗證碼幾秒後失效，預設 1 小時即可 |
   | **Email OTP Length** | **6** | 一定要是 6，App 的輸入框只有 6 格 |
4. 按 **Save**。

### 2-2 修改兩封信的內容（Email Templates）

**為什麼是兩封**：同一個登入動作，Supabase 會依對象寄不同的信：
- 這個 email **第一次**登入 → 寄「**Confirm signup**」這封
- **之後**每次登入 → 寄「**Magic Link**」這封

兩封都要改，不然第一次或之後的登入會收到「點連結」的信，iPhone 主畫面 App 用不了（點連結會跑去 Safari 開，App 沒登入）。

步驟：

1. Authentication 左側選 **Emails**（舊版叫 **Email Templates**），上方切到 **Templates** 分頁。
2. 點 **Confirm signup**：
   - **Subject**（信件主旨）改成：
     ```
     家裡點餐 登入驗證碼
     ```
   - **Body**（信件內容，右邊是 HTML 編輯框）**整段刪掉**，貼上：
     ```html
     <h2>家裡點餐 登入驗證碼</h2>
     <p>請回到 App，輸入這 6 位數字：</p>
     <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
     <p>不要點任何連結，只要輸入數字。驗證碼 1 小時內有效。</p>
     ```
   - 按 **Save changes**。
3. 點 **Magic Link**，做**一模一樣**的修改（主旨、內容都貼上面那份），按 **Save changes**。

重點：
- `{{ .Token }}` 要原封不動照打（包含大括號、空格、大寫 T），寄信時 Supabase 會把它換成 6 位數字。
- 內容裡**不要**留下原本的 `{{ .ConfirmationURL }}`（那就是登入連結）。
- 其他範本（Invite user、Change email、Reset password…）不用動，本 App 用不到。

### 2-3 設定自己的寄信服務（SMTP）

**為什麼一定要做**：Supabase 內建的寄信服務只是給開發測試用，**只會寄給這個 Supabase 專案的成員**（也就是你自己的帳號 email），而且每小時只能寄幾封。不設定的話，老婆的 email 收不到驗證碼。

SMTP 就是「替你寄信的服務」，下面兩種擇一。**家用建議選 A（Gmail）**，不需要自己的網域。

#### A. 用 Gmail 寄（建議）

1. 準備一個 Gmail 帳號當寄件人（用你自己的，或另開一個「家裡點餐」專用的都可以）。
2. 這個 Google 帳號要先開啟**兩步驟驗證**：Google 帳戶 → 安全性 → 兩步驟驗證。
3. 產生「應用程式密碼」：開 https://myaccount.google.com/apppasswords → 名稱輸入「Supabase」→ 建立 → 會出現一組 **16 個字母**的密碼，先複製起來（只會顯示一次；貼上時空格可以拿掉）。
4. 回到 Supabase：Authentication → **Emails** → 上方切到 **SMTP Settings** 分頁 → 打開 **Enable Custom SMTP**，填入：
   | 欄位 | 填什麼 |
   |---|---|
   | Sender email | 這個 Gmail 地址（例如 `xxx@gmail.com`） |
   | Sender name | `家裡點餐` |
   | Host | `smtp.gmail.com` |
   | Port number | `465` |
   | Minimum interval between emails | 保持預設 |
   | Username | 同一個 Gmail 地址 |
   | Password | 第 3 步的 16 字應用程式密碼（**不是** Gmail 登入密碼） |
5. 按 **Save changes**。

#### B. 用 Resend 寄（有自己的網域才選）

1. 到 https://resend.com 註冊，在 **Domains** 新增你的網域，照指示到網域商加 DNS 紀錄，等狀態變成 Verified。
2. 在 **API Keys** 建立一把金鑰並複製。
3. Supabase 的 SMTP Settings 填：Host `smtp.resend.com`、Port `465`、Username `resend`、Password 填剛剛的 API Key、Sender email 用該網域的地址（例如 `noreply@你的網域`）、Sender name `家裡點餐`。
4. 按 **Save changes**。

#### 寄信頻率限制（設好 SMTP 之後順便看一下）

Authentication 左側選 **Rate Limits**，「Rate limit for sending emails」預設每小時 30 封，家用夠了，不用改。
另外，同一個 email 要等 **60 秒**才能再要一次驗證碼，這是 Supabase 固定的限制，App 畫面上的倒數也是 60 秒。

### 2-4 設定網站網址（URL Configuration）

1. Authentication 左側選 **URL Configuration**。
2. **Site URL** 填 Vercel 部署後的正式網址（例如 `https://what-to-eat-xxx.vercel.app`），按 **Save changes**。
3. 還沒部署的話先跳過，第 4 步部署完再回來填。用驗證碼登入其實用不到這個網址，但填正確可以避免信裡出現 `localhost` 之類的錯誤網址。

### 2-5 確認設定成功

1. 在本機 `.env` 填好後執行 `npm run dev`，用電腦瀏覽器開 `http://localhost:5173/login`。
2. 輸入**廚師 email**（第 1 步已加進白名單）→ 按「寄驗證碼」。
3. 檢查收到的信：
   - 寄件人是你在 2-3 設定的 Sender name／Sender email → SMTP 設定成功
   - 信裡是 **6 位數字**、沒有連結 → 範本修改成功（第一次登入收到的是 Confirm signup 那封）
4. 輸入數字 → 登入後會進到「設定」頁。
5. 登出後再登入一次，這次收到的是 Magic Link 那封，同樣要是 6 位數字。
6. 輸入一個**不在白名單**的 email → 畫面顯示「這個 email 不在名單裡」，而且不會收到信。

常見問題：
| 狀況 | 原因與處理 |
|---|---|
| 收不到信 | 先看垃圾郵件匣；再到 Dashboard 左側 **Logs → Auth** 看錯誤。Gmail 常見原因是密碼填成登入密碼，要用應用程式密碼 |
| 信裡是連結不是數字 | 那封範本沒改到，回 2-2 檢查（第一次登入看 Confirm signup，之後看 Magic Link） |
| 數字是 8 位、輸入框只有 6 格 | 2-1 的 Email OTP Length 沒設成 6 |
| 顯示「寄太多次了」 | 60 秒內重複要求，等倒數結束再按「重新寄送」 |

## 3. VAPID 金鑰與 Edge Function

```bash
npx web-push generate-vapid-keys --json   # 一次性產生，不會加入專案依賴
supabase secrets set VAPID_PUBLIC_KEY=<publicKey> VAPID_PRIVATE_KEY=<privateKey> VAPID_SUBJECT=mailto:<你的 email>
supabase functions deploy send-test-push
supabase functions deploy open-order        # M3：開單並推播
```

函式內部會自己驗證 JWT 並確認是廚師。若呼叫時一直回 401「Invalid JWT」（新版 JWT 簽章金鑰的專案可能發生），改用
`supabase functions deploy send-test-push --no-verify-jwt` 重新部署。

## 4. 前端

1. 複製 `.env.example` 為 `.env`，填入：
   - `VITE_SUPABASE_URL`：專案網址，格式是 `https://<project ref>.supabase.co`（project ref 就是 `supabase link` 用的那串）。也可以在 Dashboard 專案首頁上方按 **Connect**，或左下角齒輪 **Project Settings → Data API** 看到 **Project URL**。
   - `VITE_SUPABASE_ANON_KEY`：**Project Settings → API Keys**。新版介面有兩種，擇一即可：
     - **Publishable key**（`sb_publishable_` 開頭）
     - 或切到 **Legacy API Keys** 分頁，複製 **anon / public**（`eyJ` 開頭的長字串）
   - ⚠️ 同一頁的 **Secret key**／**service_role** 絕對不要填進 `.env` 或前端，那把可以繞過所有權限。
   - 也可以用 CLI 查：`supabase projects api-keys --project-ref <project ref>`
   - `VITE_VAPID_PUBLIC_KEY`：上一步的 publicKey（和 Edge Function secret 必須是同一把）
2. 部署到 Vercel：匯入 repo，Framework 選 Vite，在 Environment Variables 填上述三個值。`vercel.json` 已設定 SPA 路由改寫。
3. iPhone 推播必須是 **HTTPS 的正式網址**（`localhost` 或區網 IP 在 iPhone 上無法測推播）。

## 5. M0 真機驗收流程

1. 老婆的 iPhone（iOS 16.4+）用 **Safari** 開正式網址 → 登入 → 看到「先把 App 放到主畫面」→ 分享 → 加入主畫面。
2. 從主畫面圖示開啟 → **再登入一次**（主畫面 App 與 Safari 的登入狀態不共用）→ 「開啟通知」→ 允許。
3. Dashboard → Table Editor → `push_subscriptions` 出現一筆她的裝置。
4. 她把 App 滑掉關閉。廚師在電腦瀏覽器登入 → `/chef/settings` → 「發送測試推播給所有用餐者」→ 她的手機 5 秒內跳出「測試通知」。
5. 點通知 → 開啟 App。
6. 用不在白名單的 email 登入 → 顯示「這個 email 不在名單裡」，收不到驗證碼。
7. 隔天不開 App，再按一次推播測試，確認仍收得到。

## 6. 匯入現有食譜（一次性，SPEC §12）

在自己的電腦執行，不屬於 App。需要 `service_role` 金鑰（Dashboard → Project Settings → API Keys），**只放在當下的 shell，不要寫進任何檔案**。

1. 照 `docs/recipes.import.example.json` 的格式寫好 `recipes.import.json`，放在專案根目錄（已在 `.gitignore`，不會被 commit）。
2. 先試跑，只列出將新增／略過的項目，不寫入：
   ```bash
   SUPABASE_SERVICE_ROLE_KEY='貼上金鑰' npm run import-recipes -- recipes.import.json
   ```
   格式有錯時會整批拒絕，並列出是第幾道菜、哪一項。
3. 確認無誤後加 `--apply` 才真的寫入：
   ```bash
   SUPABASE_SERVICE_ROLE_KEY='貼上金鑰' npm run import-recipes -- recipes.import.json --apply
   ```
   重跑不會重複：菜名或食材名稱已存在就略過。

需要 Node 23.6 以上（直接執行 TypeScript）。
