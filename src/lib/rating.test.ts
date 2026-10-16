import { describe, expect, it } from 'vitest'
import { formatScore, isValidScore, scoreFromStar, starFill, stepScore } from './rating'

describe('isValidScore', () => {
  it('0 到 5、以 0.5 為單位共 11 個值都合法', () => {
    const all = Array.from({ length: 11 }, (_, i) => i / 2)
    expect(all.every(isValidScore)).toBe(true)
  })

  it('0.3、5.5、-0.5 不合法', () => {
    expect(isValidScore(0.3)).toBe(false)
    expect(isValidScore(5.5)).toBe(false)
    expect(isValidScore(-0.5)).toBe(false)
  })
})

describe('stepScore', () => {
  it('每次增減 0.5', () => {
    expect(stepScore(3, 1)).toBe(3.5)
    expect(stepScore(3, -1)).toBe(2.5)
  })

  it('夾在 0 到 5；0 分是有效分數', () => {
    expect(stepScore(5, 1)).toBe(5)
    expect(stepScore(0.5, -1)).toBe(0)
    expect(stepScore(0, -1)).toBe(0)
  })

  it('未評分：＋ 從 0.5 開始，− 維持未評分', () => {
    expect(stepScore(null, 1)).toBe(0.5)
    expect(stepScore(null, -1)).toBeNull()
  })
})

describe('scoreFromStar / starFill', () => {
  it('點左半邊是半顆，右半邊是整顆', () => {
    expect(scoreFromStar(0, true)).toBe(0.5)
    expect(scoreFromStar(0, false)).toBe(1)
    expect(scoreFromStar(4, true)).toBe(4.5)
    expect(scoreFromStar(4, false)).toBe(5)
  })

  it('4.5 分：前四顆滿、第五顆半', () => {
    expect([0, 1, 2, 3, 4].map((i) => starFill(4.5, i))).toEqual(['full', 'full', 'full', 'full', 'half'])
  })

  it('0 分與未評分都是空星（由數字區分）', () => {
    expect([0, 1, 2, 3, 4].map((i) => starFill(0, i))).toEqual(Array(5).fill('empty'))
    expect(starFill(null, 0)).toBe('empty')
  })
})

describe('formatScore', () => {
  it('一律顯示一位小數', () => {
    expect(formatScore(4)).toBe('4.0')
    expect(formatScore(4.5)).toBe('4.5')
    expect(formatScore(0)).toBe('0.0')
  })
})
