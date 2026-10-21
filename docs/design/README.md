# 設計稿

UI 設計稿的匯出。每個 `*.dc.html` 是一張 390 寬的畫板（手機尺寸），版面、字級、間距、顏色都寫在 inline style 裡，可直接當樣式參考。`canvas.json` 是畫布上的排列。

> 這些檔案需要設計工具的執行環境才能完整渲染，直接用瀏覽器開可能缺字型或排版。**看版面時請以檔案內的 HTML 與 inline style 為準**，不要照抄 inline style 的寫法；請轉成 Tailwind 與語意 token（見 `CLAUDE.md`「色彩」）。

## 畫板 → 路由

| 畫板 | 路由／用途 |
|---|---|
| Login | `/login`（Email 6 位數 OTP） |
| Install | `/install`（加入主畫面教學） |
| EnablePush | `/enable-push` |
| Main | `/chef` 廚師首頁 |
| ChefInventory / ChefInventoryNew | `/chef/inventory`、`/chef/inventory/new` |
| ChefRecipes | `/chef/recipes`（搜尋、分類篩選、依分類分組） |
| ChefRecipeEdit | `/chef/recipes/:id`（含分類單選、回饋橫幅） |
| ChefIngredientPicker / ChefSeasoningPicker | 選主要食材（含數量）／選調味料 |
| ChefStartOrder | `/chef/start`（選模式：我來決定菜單／讓家人點；選菜） |
| ChefOrders | `/chef/orders`（讓家人點，確認前） |
| ChefOrdersFixed | `/chef/orders`（我決定菜單，確認前；上半主菜單、下半家人加點） |
| ChefConfirmSheet | 確認今日菜單（底部面板） |
| ChefOrdersConfirmed | `/chef/orders`（已確認：做好了＋「這次不做」） |
| ChefCookSheet | 做好了：確認扣除（底部面板） |
| ChefShopping | `/chef/orders` 的「待買」分頁 |
| ChefFeedback | `/chef/feedback` |
| ChefSettings | `/chef/settings` |
| DinerOrder | `/order`：讓家人點，進行中 |
| DinerMenuFixed | `/order`：我決定菜單，主菜單唯讀＋加點區 |
| DinerOrderEmpty | `/order`：尚未開單 |
| DinerOrderClosed | `/order`：今日菜單已確定 |
| DinerFeedback | `/feedback` |

### 追加 E：取消整張單（SPEC D19）

| 畫板 | 路由／用途 |
|---|---|
| ChefOrdersCancel | `/chef/orders`：已確認、還沒做任何一道，最下方有「取消這張單」 |
| ChefCancelSheet | 取消這張單？（防手滑底部面板） |
| ChefOrdersAfterCancel | `/chef/orders`：取消後回到「還沒有點餐單」 |
| DinerCancelBefore | `/order`：取消前（嵌入 DinerOrderClosed） |
| DinerCancelPush | 家人收到「這餐取消了」推播 |
| DinerCancelAfter | `/order`：取消後回到尚未開單（嵌入 DinerOrderEmpty） |

### 追加 F：家人回覆與通知廚師（SPEC D20）

| 畫板 | 路由／用途 |
|---|---|
| DinerFixedNoAdd | `/order`（我決定菜單）：沒勾任何加點時，底部主按鈕為「不加點，就吃這些」 |
| DinerFixedAddOne | `/order`（我決定菜單）：勾了加點，按鈕變「送出加點（N 道）」 |
| DinerFixedNoAddWait | `/order`：選了不加點後的等待畫面（「我想加點」可回菜單） |
| ChefOrdersFixedReplies | `/chef/orders`（我決定菜單，確認前）：「家人回覆」卡片＋主菜單＋家人加點 |
| ChefRepliesPush | 廚師收到「家人回覆 N／M」推播（同一張單只留最新一則） |
| ChefSettingsPush | `/chef/settings`：「我的通知」區，廚師自己按「開啟通知」 |
| DinerOrderSkip | `/order`（讓家人點）：沒勾任何菜時，底部次要按鈕為「這餐不點」 |
| DinerSkipWait | `/order`：選了這餐不點後的等待畫面（「我想點餐」可回菜單） |
| ChefOrdersReplies | `/chef/orders`（讓家人點，確認前）：「家人回覆」卡片＋候選菜 |

### 追加 G：訂單頁看食譜（SPEC D21）

| 畫板 | 路由／用途 |
|---|---|
| ChefOrdersRecipeLink | `/chef/orders`（已確認）：菜名區可點、菜名旁「›」，和「做好了」按鈕分開 |
| ChefRecipeView | `/chef/orders/recipes/:id`：唯讀食譜，缺的食材標「缺 N」、沒有的調味料標「沒有」，右上「編輯」 |

## 注意

- 畫板上的資料（菜名、人名、數量）都是示意。
- 清單類畫面在畫板上被截斷；實作時清單區可捲動，頂端標題、分類膠囊列與底部主按鈕固定。
- 底部分頁列：首頁／冰箱／食譜／訂單／設定（廚師端）。用餐者端沒有分頁列。
