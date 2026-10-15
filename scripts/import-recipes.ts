// 一次性食譜匯入工具（SPEC §12）。在廚師的電腦本機執行，不屬於 App、不會部署。
//
//   SUPABASE_SERVICE_ROLE_KEY=... npm run import-recipes -- recipes.import.json          # 試跑，不寫入
//   SUPABASE_SERVICE_ROLE_KEY=... npm run import-recipes -- recipes.import.json --apply  # 真的寫入
//
// service_role 金鑰只從環境變數讀取，不得寫進任何檔案。專案網址讀 SUPABASE_URL，沒有就用 .env 的 VITE_SUPABASE_URL。

import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../src/types/database.ts'
import type { ImportPlan, PlannedRecipe } from './recipe-import-plan.ts'
import { normalizeName, planImport } from './recipe-import-plan.ts'

type Client = ReturnType<typeof createClient<Database>>

function fail(message: string): never {
  console.error(`✗ ${message}`)
  process.exitCode = 1
  throw new Error(message)
}

function connect(): Client {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url) fail('缺少 SUPABASE_URL（或 .env 的 VITE_SUPABASE_URL）')
  if (!key) fail('缺少環境變數 SUPABASE_SERVICE_ROLE_KEY（只放在自己的 shell，不要寫進檔案）')
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

async function readJson(path: string): Promise<unknown> {
  let text: string
  try {
    text = await readFile(path, 'utf8')
  } catch {
    fail(`讀不到檔案：${path}`)
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    fail(`不是合法的 JSON：${error instanceof Error ? error.message : String(error)}`)
  }
}

function describeRecipe(recipe: PlannedRecipe): string {
  return `${recipe.name}［${recipe.category}］主要食材 ${recipe.ingredients.length} 項、調味料 ${recipe.seasonings.length} 項、做法 ${recipe.steps.length} 步`
}

function printPlan(plan: ImportPlan): void {
  console.log(`\n將新增的食材（${plan.newIngredients.length}）`)
  for (const i of plan.newIngredients) {
    console.log(`  + ${i.name}（${i.category}・單位 ${i.unit}${i.is_seasoning ? '・只檢查有沒有' : ''}）`)
  }
  console.log(`略過：資料庫已有的食材（${plan.skippedIngredients.length}）`)
  for (const name of plan.skippedIngredients) console.log(`  - ${name}`)
  console.log(`\n將新增的食譜（${plan.recipes.length}）`)
  for (const r of plan.recipes) console.log(`  + ${describeRecipe(r)}`)
  console.log(`略過：資料庫已有的食譜（${plan.skippedRecipes.length}）`)
  for (const name of plan.skippedRecipes) console.log(`  - ${name}`)
}

/** 每道食譜原子寫入：食材關聯寫入失敗就刪掉剛建立的食譜 */
async function insertRecipe(db: Client, recipe: PlannedRecipe, idByName: Map<string, string>): Promise<void> {
  const { data, error } = await db
    .from('recipes')
    .insert({ name: recipe.name, description: recipe.description, category: recipe.category, steps: recipe.steps })
    .select('id')
    .single()
  if (error) throw error

  const lines = [
    ...recipe.ingredients.map((i) => ({ ingredient_id: idByName.get(i.name), quantity: i.quantity })),
    ...recipe.seasonings.map((name) => ({ ingredient_id: idByName.get(name), quantity: null })),
  ]
  const rows = lines.map((line) => {
    if (!line.ingredient_id) throw new Error('食材對應失敗')
    return { recipe_id: data.id, ingredient_id: line.ingredient_id, quantity: line.quantity }
  })
  if (rows.length === 0) return

  const { error: linesError } = await db.from('recipe_ingredients').insert(rows)
  if (linesError) {
    const { error: rollbackError } = await db.from('recipes').delete().eq('id', data.id)
    if (rollbackError) throw new Error(`${linesError.message}；而且撤銷失敗，請手動刪除食譜「${recipe.name}」`)
    throw linesError
  }
}

async function apply(db: Client, plan: ImportPlan): Promise<void> {
  if (plan.newIngredients.length > 0) {
    const { error } = await db.from('ingredients').insert(plan.newIngredients)
    if (error) fail(`新增食材失敗，沒有寫入任何食譜：${error.message}`)
    console.log(`✓ 新增食材 ${plan.newIngredients.length} 項`)
  }

  const { data: all, error } = await db.from('ingredients').select('id, name')
  if (error) fail(`讀取食材失敗：${error.message}`)
  const idByName = new Map(all.map((i) => [normalizeName(i.name), i.id]))

  let failed = 0
  for (const recipe of plan.recipes) {
    try {
      await insertRecipe(db, recipe, idByName)
      console.log(`✓ ${recipe.name}`)
    } catch (e) {
      failed += 1
      console.error(`✗ ${recipe.name}：${e instanceof Error ? e.message : String(e)}（這道沒有寫入）`)
    }
  }
  console.log(`\n完成：新增 ${plan.recipes.length - failed} 道，失敗 ${failed} 道，略過 ${plan.skippedRecipes.length} 道。`)
  if (failed > 0) process.exitCode = 1
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const applyMode = args.includes('--apply')
  const path = args.find((a) => !a.startsWith('--')) ?? 'recipes.import.json'

  const raw = await readJson(path)
  const db = connect()

  const [ingredients, recipes] = await Promise.all([
    db.from('ingredients').select('id, name, is_seasoning'),
    db.from('recipes').select('name'),
  ])
  if (ingredients.error) fail(`讀取食材失敗：${ingredients.error.message}`)
  if (recipes.error) fail(`讀取食譜失敗：${recipes.error.message}`)

  const result = planImport(raw, {
    ingredients: ingredients.data,
    recipeNames: recipes.data.map((r) => r.name),
  })
  if (!result.ok) {
    console.error(`✗ 格式有誤，整批不匯入（共 ${result.errors.length} 個問題）：`)
    for (const message of result.errors) console.error(`  - ${message}`)
    process.exitCode = 1
    return
  }

  console.log(applyMode ? `寫入模式：${path}` : `試跑（不會寫入）：${path}`)
  printPlan(result.plan)
  if (!applyMode) {
    console.log('\n確認沒問題後，加上 --apply 再跑一次才會真的寫入。')
    return
  }
  console.log('')
  await apply(db, result.plan)
}

main().catch((error: unknown) => {
  // fail() 已經印過訊息
  if (process.exitCode !== 1) console.error(error)
  process.exitCode = 1
})
