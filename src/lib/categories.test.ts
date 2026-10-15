import { describe, expect, it } from 'vitest'
import { countByCategory, groupByCategory, isRecipeCategory } from './categories'

describe('groupByCategory', () => {
  it('依固定順序分組，空分類不出現，組內維持原順序', () => {
    const items = [
      { name: '蔥蛋', category: '蛋豆' },
      { name: '三杯雞', category: '肉類' },
      { name: '玉子燒', category: '蛋豆' },
      { name: '煎牛排', category: '肉類' },
    ]
    expect(groupByCategory(items).map((g) => [g.category, g.items.map((i) => i.name)])).toEqual([
      ['肉類', ['三杯雞', '煎牛排']],
      ['蛋豆', ['蔥蛋', '玉子燒']],
    ])
  })

  it('不認得的分類歸到其他', () => {
    expect(groupByCategory([{ category: '甜點' }])).toEqual([{ category: '其他', items: [{ category: '甜點' }] }])
  })
})

describe('countByCategory', () => {
  it('計算各分類數量，0 不出現', () => {
    expect(countByCategory([{ category: '肉類' }, { category: '肉類' }, { category: '湯品' }])).toEqual({
      肉類: 2,
      湯品: 1,
    })
  })
})

describe('isRecipeCategory', () => {
  it('只接受七種分類', () => {
    expect(isRecipeCategory('飯麵')).toBe(true)
    expect(isRecipeCategory('主食')).toBe(false)
  })
})
