import { describe, expect, it } from 'vitest'
import { formatQuantity, parseQuantity, quantityStep, stepQuantity } from './quantity'

describe('parseQuantity', () => {
  it('接受大於 0 的整數與小數', () => {
    expect(parseQuantity('300')).toBe(300)
    expect(parseQuantity(' 0.5 ')).toBe(0.5)
  })

  it('拒絕 0、負數、空白與非數字', () => {
    expect(parseQuantity('0')).toBeNull()
    expect(parseQuantity('-1')).toBeNull()
    expect(parseQuantity('')).toBeNull()
    expect(parseQuantity('abc')).toBeNull()
    expect(parseQuantity('1e3')).toBeNull()
  })
})

describe('stepQuantity', () => {
  it('依單位步進，不會小於 0', () => {
    expect(stepQuantity('300', quantityStep('g'), 1)).toBe('350')
    expect(stepQuantity('', quantityStep('顆'), 1)).toBe('1')
    expect(stepQuantity('0.5', 1, -1)).toBe('0')
    expect(stepQuantity('0.1', 0.2, 1)).toBe('0.3')
  })
})

describe('formatQuantity', () => {
  it('去掉浮點誤差', () => {
    expect(formatQuantity(0.1 + 0.2)).toBe('0.3')
    expect(formatQuantity(900)).toBe('900')
  })
})
