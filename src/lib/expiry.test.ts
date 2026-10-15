import { describe, expect, it } from 'vitest'
import { daysLeft, expiringSoon, expiryLabel, expiryStatus, needsAction, sortByExpiry } from './expiry'

const TODAY = '2026-10-13'

describe('expiryStatus', () => {
  it('昨天到期為已過期（紅）', () => {
    expect(expiryStatus('2026-10-12', TODAY)).toBe('expired')
  })

  it('今天到期為即將到期（橘）', () => {
    expect(expiryStatus('2026-10-13', TODAY)).toBe('soon')
  })

  it('3 天內為即將到期，第 4 天起為正常', () => {
    expect(expiryStatus('2026-10-14', TODAY)).toBe('soon')
    expect(expiryStatus('2026-10-16', TODAY)).toBe('soon')
    expect(expiryStatus('2026-10-17', TODAY)).toBe('ok')
  })

  it('跨月、跨年都以日曆天計算', () => {
    expect(expiryStatus('2026-11-01', '2026-10-31')).toBe('soon')
    expect(expiryStatus('2026-12-31', '2027-01-01')).toBe('expired')
    expect(daysLeft('2027-01-02', '2026-12-30')).toBe(3)
  })

  it('跨過台灣以外地區的夏令時間切換仍是整天', () => {
    expect(daysLeft('2026-11-02', '2026-10-31')).toBe(2)
    expect(daysLeft('2027-03-15', '2027-03-13')).toBe(2)
  })
})

describe('expiryLabel', () => {
  it('依天數顯示文字', () => {
    expect(expiryLabel('2026-10-10', TODAY)).toBe('已過期 3 天')
    expect(expiryLabel('2026-10-12', TODAY)).toBe('已過期 1 天')
    expect(expiryLabel('2026-10-13', TODAY)).toBe('今天到期')
    expect(expiryLabel('2026-10-14', TODAY)).toBe('剩 1 天')
    expect(expiryLabel('2026-10-29', TODAY)).toBe('剩 16 天')
  })
})

describe('needsAction', () => {
  it('已過期與今天到期需處理，明天到期不用', () => {
    expect(needsAction('2026-10-12', TODAY)).toBe(true)
    expect(needsAction('2026-10-13', TODAY)).toBe(true)
    expect(needsAction('2026-10-14', TODAY)).toBe(false)
  })
})

const ITEMS = [
  { name: '雞蛋', expiresOn: '2026-10-29' },
  { name: '雞胸肉', expiresOn: '2026-10-14' },
  { name: '牛奶', expiresOn: '2026-10-12' },
  { name: '高麗菜', expiresOn: '2026-10-20' },
  { name: '豬絞肉', expiresOn: '2026-10-13' },
  { name: '青蔥', expiresOn: '2026-10-16' },
  { name: '九層塔', expiresOn: '2026-10-15' },
  { name: '醬油', expiresOn: '2027-06-05' },
  { name: '過期很久', expiresOn: '2026-09-01' },
]

describe('sortByExpiry', () => {
  it('已過期 → 即將到期 → 正常，同狀態內越早到期越前面', () => {
    const sorted = sortByExpiry(ITEMS)
    expect(sorted.map((i) => i.name)).toEqual([
      '過期很久',
      '牛奶',
      '豬絞肉',
      '雞胸肉',
      '九層塔',
      '青蔥',
      '高麗菜',
      '雞蛋',
      '醬油',
    ])
    expect(sorted.map((i) => expiryStatus(i.expiresOn, TODAY))).toEqual([
      'expired',
      'expired',
      'soon',
      'soon',
      'soon',
      'soon',
      'ok',
      'ok',
      'ok',
    ])
  })

  it('同一天到期依名稱排序', () => {
    const sorted = sortByExpiry([
      { name: '洋蔥', expiresOn: '2026-10-20' },
      { name: '大蒜', expiresOn: '2026-10-20' },
    ])
    expect(sorted.map((i) => i.name)).toEqual(['大蒜', '洋蔥'].sort((a, b) => a.localeCompare(b, 'zh-Hant')))
  })

  it('不改動原陣列', () => {
    const copy = [...ITEMS]
    sortByExpiry(ITEMS)
    expect(ITEMS).toEqual(copy)
  })
})

describe('expiringSoon', () => {
  it('只取已過期與即將到期，最多 limit 項', () => {
    expect(expiringSoon(ITEMS, TODAY, 5).map((i) => i.name)).toEqual([
      '過期很久',
      '牛奶',
      '豬絞肉',
      '雞胸肉',
      '九層塔',
    ])
  })

  it('全部正常時為空', () => {
    expect(expiringSoon([{ name: '醬油', expiresOn: '2027-06-05' }], TODAY, 5)).toEqual([])
  })
})
