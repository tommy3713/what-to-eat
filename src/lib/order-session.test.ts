import { describe, expect, it } from 'vitest'
import type { MenuEntry, MenuSource } from './order-session'
import {
  buildMenuSnapshot,
  candidateIds,
  dinersByRecipe,
  eatenRecipeIds,
  parseMenuSnapshot,
  pendingRecipeIds,
  sortByOrderCount,
} from './order-session'

function source(id: string, name: string, short = false, usesExpiring = false): MenuSource {
  return { id, name, description: null, category: '肉類', short, usesExpiring }
}

function entry(recipe_id: string, chef_pick = false): MenuEntry {
  return {
    recipe_id,
    name: recipe_id,
    description: null,
    category: '其他',
    short: false,
    uses_expiring: false,
    chef_pick,
  }
}

describe('buildMenuSnapshot', () => {
  it('依菜單規則排序：足夠在前、建議優先吃在前、再依名稱', () => {
    const menu = buildMenuSnapshot(
      [source('b', '煎牛排', true), source('a', '蔥蛋'), source('c', '三杯雞', false, true)],
      null,
    )
    expect(menu.map((m) => m.recipe_id)).toEqual(['c', 'a', 'b'])
    expect(menu.every((m) => !m.chef_pick)).toBe(true)
    expect(menu[0]).toMatchObject({ short: false, uses_expiring: true })
    expect(menu[2]).toMatchObject({ short: true, uses_expiring: false })
  })

  it('fixed：只有廚師選的菜 chef_pick 為 true', () => {
    const menu = buildMenuSnapshot([source('a', '蔥蛋'), source('b', '煎牛排')], new Set(['b']))
    expect(menu.find((m) => m.recipe_id === 'b')?.chef_pick).toBe(true)
    expect(menu.find((m) => m.recipe_id === 'a')?.chef_pick).toBe(false)
  })

  it('不認得的分類歸到「其他」', () => {
    const menu = buildMenuSnapshot([{ ...source('a', '蔥蛋'), category: '甜點' }], null)
    expect(menu[0]?.category).toBe('其他')
  })
})

describe('parseMenuSnapshot', () => {
  it('讀回快照，格式不對的項目略過', () => {
    const raw = [
      { recipe_id: 'a', name: '蔥蛋', description: '', category: '蛋豆', short: true, uses_expiring: false, chef_pick: false },
      { name: '沒有 id' },
      'x',
    ]
    expect(parseMenuSnapshot(raw)).toEqual([
      { recipe_id: 'a', name: '蔥蛋', description: null, category: '蛋豆', short: true, uses_expiring: false, chef_pick: false },
    ])
    expect(parseMenuSnapshot(null)).toEqual([])
  })
})

describe('candidateIds', () => {
  const menu = [entry('a', true), entry('b'), entry('c'), entry('d')]

  it('廚師主菜單 ∪ 有人點的菜，依菜單順序，不重複', () => {
    const items = [
      { recipe_id: 'c', diner_id: 'wife' },
      { recipe_id: 'a', diner_id: 'wife' },
      { recipe_id: 'c', diner_id: 'mom' },
    ]
    expect(candidateIds(menu, items)).toEqual(['a', 'c'])
  })

  it('pick 單沒人點時沒有候選菜', () => {
    expect(candidateIds([entry('a'), entry('b')], [])).toEqual([])
  })
})

describe('pendingRecipeIds', () => {
  const menu = [entry('a', true), entry('b'), entry('c')]
  const items = [{ recipe_id: 'b', diner_id: 'wife' }]

  it('未確認：以候選菜計算', () => {
    expect(pendingRecipeIds(null, menu, items, new Set())).toEqual(['a', 'b'])
  })

  it('已確認：改以最終菜單計算', () => {
    expect(pendingRecipeIds(['b', 'c'], menu, items, new Set())).toEqual(['b', 'c'])
  })

  it('已做過的菜不計入', () => {
    expect(pendingRecipeIds(['a', 'b'], menu, items, new Set(['a']))).toEqual(['b'])
    expect(pendingRecipeIds(null, menu, items, new Set(['b']))).toEqual(['a'])
  })
})

describe('dinersByRecipe / sortByOrderCount', () => {
  const items = [
    { recipe_id: 'noodle', diner_id: 'wife' },
    { recipe_id: 'chicken', diner_id: 'wife' },
    { recipe_id: 'chicken', diner_id: 'mom' },
  ]

  it('依菜色彙總點的人', () => {
    const diners = dinersByRecipe(items)
    expect(diners.get('chicken')).toEqual(['wife', 'mom'])
    expect(diners.get('noodle')).toEqual(['wife'])
  })

  it('點的人多的在前，同人數維持原順序', () => {
    const diners = dinersByRecipe(items)
    const sorted = sortByOrderCount([entry('egg'), entry('noodle'), entry('chicken')], diners)
    expect(sorted.map((e) => e.recipe_id)).toEqual(['chicken', 'noodle', 'egg'])
  })
})

describe('eatenRecipeIds', () => {
  const menu = [entry('a', true), entry('b'), entry('c'), entry('d')]

  it('已確認：最終菜單全部，包含她沒點但廚師決定要做的', () => {
    expect(eatenRecipeIds(['c', 'a'], menu, new Set(['b', 'c']))).toEqual(['a', 'c'])
  })

  it('她點了但這次沒做的菜不算', () => {
    expect(eatenRecipeIds(['a'], menu, new Set(['b']))).toEqual(['a'])
  })

  it('被新單強制結束（final_menu 為 null）：廚師選的菜＋她自己點的', () => {
    expect(eatenRecipeIds(null, menu, new Set(['c']))).toEqual(['a', 'c'])
  })
})
