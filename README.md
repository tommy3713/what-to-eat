# What to Eat

A meal-ordering and fridge-inventory PWA for my family. I cook. My family gets a push notification on their iPhones, picks what they want from a menu that knows what's in the fridge, and rates the dishes after dinner.

I built it to fix a daily problem: nobody knew what was in the fridge, what was about to expire, or what to buy, so "what should we eat tonight?" took longer than cooking.

> UI text, the spec and the AI rules file are in Traditional Chinese, because the app is for my family. 中文說明見 [README.zh-TW.md](README.zh-TW.md)。

<!-- Screenshots or a demo GIF go here, e.g. docs/demo.gif -->

## What it does

| For the chef | For the family |
|---|---|
| Track fridge stock in batches with expiry dates (red: expired, orange: 3 days or less, green: fine) | Get a push notification when an order opens |
| Manage recipes: main ingredients with quantities, seasonings, prep and steps, a link to a cooking video | Pick several dishes, or reply "skip this meal", and change your mind until the menu is confirmed |
| Open an order in one of two modes: the family picks, or the chef sets the menu and the family can add dishes | See what everyone else ordered |
| Watch orders arrive live, then confirm tonight's menu | See the final menu, including dishes that were dropped |
| Get a shopping list: ingredients for the ordered dishes, minus what's in stock | Rate each dish (0–5, in halves) and leave feedback |
| Mark a dish as cooked: the app pre-fills which batches to deduct, oldest expiry first, and the chef confirms | |

The menu flags dishes we're short on ingredients for (they can still be ordered; the chef buys what's missing) and dishes that use up food that's about to expire.

## Architecture

![Architecture diagram](docs/architecture.png)

- **Frontend:** React 19, TypeScript (`strict`), Tailwind CSS, React Router, TanStack Query, `vite-plugin-pwa` with a hand-written service worker. Deployed on Vercel from `main`.
- **Backend:** Supabase. Postgres with Row Level Security for the `chef` and `diner` roles, email OTP auth limited to an allow-list, Realtime for the live order board, and Deno Edge Functions that send Web Push with VAPID keys.
- **Tests:** Vitest unit tests for the pure business logic.

### Design decisions

- **The database stores data; the logic lives in pure functions.** Expiry status, "can we cook this now", oldest-expiry-first (FEFO) deduction and the shopping list are functions in [`src/lib/`](src/lib). They don't import React or Supabase or call `Date.now()`; the date is a parameter, so they are fully testable. The exceptions are RLS and `confirm_cook`, which has to be a database transaction.
- **The menu is a snapshot.** Opening an order freezes the menu, with "short on ingredients" and "use soon" flags, so everyone orders from the same list even if stock changes.
- **No order state machine.** An order is open or closed, plus a final menu and an optional cancel timestamp. That kept the rules and the RLS policies small.
- **The service worker caches static assets only.** API responses are never cached, so the family never sees a stale menu.

### iOS web push lessons

- Web push on iOS (16.4+) works only for sites added to the home screen, so the app detects standalone mode and shows an install guide first.
- Every `push` event shows a notification. iOS can revoke the permission if a push arrives and nothing is shown.
- The permission prompt appears only after a tap.
- Login uses a 6-digit email code instead of a magic link, because a link opens in Safari rather than the home-screen app.

## How it was built: spec-driven development with an AI agent

I wrote the code with [Claude Code](https://claude.com/claude-code), but managed it like a teammate rather than a text box:

1. **[`SPEC.md`](SPEC.md)** is the single source of truth: numbered product decisions (D1–D21), the data model, RLS rules, business rules, routes, an explicit "do not build" list, and acceptance criteria for each milestone.
2. **[`CLAUDE.md`](CLAUDE.md)** holds the rules for the agent: a locked tech stack, no new dependency without approval, no `any` and no `@ts-ignore`, never edit a test's expected value to make it pass, and stop and ask when something is ambiguous.
3. **Milestones, riskiest first.** M0 was only a push-notification prototype. Then M1 inventory, M2 recipes, M3 ordering and M4 feedback. After each one the agent reported against the acceptance list, and I tested on a real iPhone before approving the next.
4. **Add-ons go through the same process.** Each new feature (A–G in the spec) gets a spec section with acceptance criteria before any code. The later, larger ones were built on their own branch and merged through a pull request.

Recipes were bootstrapped from 50+ cooking videos I'd saved on Instagram: the AI turned their transcripts into structured recipes, and a one-off script ([`scripts/import-recipes.ts`](scripts/import-recipes.ts)) imported them, with a dry run by default.

## Project structure

```
src/
  lib/            pure functions + unit tests (expiry, makeable, fefo, shopping, …)
  features/       one folder per feature, each with its TanStack Query hooks
  components/ui/  shared UI components, styled with Tailwind
  sw.ts           service worker: precache + push handling
supabase/
  migrations/     every schema change, versioned
  functions/      Edge Functions: open-order, cancel-order, notify-chef, send-test-push
docs/design/      UI design exports (390 px mobile artboards)
scripts/          one-off local tools, not deployed
```

## Running it

```bash
npm install
cp .env.example .env   # Supabase URL, anon key, VAPID public key
npm run dev
npm run test           # Vitest
npm run typecheck
```

Setting up Supabase (migrations, the auth email template, SMTP, VAPID secrets) and deploying are covered step by step in [`docs/setup.md`](docs/setup.md), which is in Chinese.
