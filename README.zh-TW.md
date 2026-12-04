# 要吃啥

家庭點餐與冰箱管理 PWA。廚師管理冰箱庫存、私房食譜與每餐菜單，家人在 iPhone 上收到推播後點餐或查看今日菜單。

## 文件

| 檔案 | 內容 |
|---|---|
| `CLAUDE.md` | 給 Claude Code 的工作規則（技術棧、目錄、風格、UI 色彩、里程碑節奏） |
| `SPEC.md` | 產品決策（D1–D17）、資料模型、RLS、業務規則、Edge Functions、路由、里程碑與驗收條件 |
| `docs/design/` | UI 設計稿（見該資料夾 `README.md`） |
| `docs/recipes.import.example.json` | 食譜匯入格式範例（SPEC §12，M2 才用） |

## 開始

在這個資料夾打開 Claude Code，第一句話：

> 請先讀完 `CLAUDE.md`、`SPEC.md` 與 `docs/design/README.md`，然後只做 M0（推播原型）。做完逐項對照驗收條件回報，等我確認再往下。

之後每個里程碑（M1 → M4）重複同樣流程。
