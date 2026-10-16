import { describe, expect, it } from 'vitest'
import { addDays, diffDays, formatClock, formatHeaderDate, formatMoment, formatShortDate, localDate } from './date'

describe('localDate', () => {
  it('以 Asia/Taipei 判斷日期：UTC 16:00 已是台灣隔天', () => {
    expect(localDate(new Date('2026-10-13T15:59:59Z'), 'Asia/Taipei')).toBe('2026-10-13')
    expect(localDate(new Date('2026-10-13T16:00:00Z'), 'Asia/Taipei')).toBe('2026-10-14')
  })
})

describe('addDays / diffDays', () => {
  it('跨月、跨年、閏年', () => {
    expect(addDays('2026-10-13', 3)).toBe('2026-10-16')
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-10-13', 365)).toBe('2027-10-13')
    expect(diffDays('2026-10-16', '2026-10-13')).toBe(3)
    expect(diffDays('2026-10-12', '2026-10-13')).toBe(-1)
  })
})

describe('formatShortDate', () => {
  it('同年顯示月/日，不同年顯示完整日期', () => {
    expect(formatShortDate('2026-10-02', '2026-10-13')).toBe('10/2')
    expect(formatShortDate('2027-06-05', '2026-10-13')).toBe('2027/06/05')
  })
})

describe('formatHeaderDate', () => {
  it('月日與星期', () => {
    expect(formatHeaderDate('2026-10-13')).toBe('10 月 13 日　週二')
    expect(formatHeaderDate('2026-10-18')).toBe('10 月 18 日　週日')
  })
})

describe('formatClock', () => {
  it('以指定時區顯示 24 小時制的時:分', () => {
    expect(formatClock('2026-10-16T09:42:00Z', 'Asia/Taipei')).toBe('17:42')
    expect(formatClock('2026-10-15T16:05:00Z', 'Asia/Taipei')).toBe('00:05')
  })
})

describe('formatMoment', () => {
  const TODAY = '2026-10-16'
  it('今天、昨天、更早', () => {
    expect(formatMoment('2026-10-16T11:20:00Z', TODAY, 'Asia/Taipei')).toBe('今天 19:20')
    expect(formatMoment('2026-10-15T11:20:00Z', TODAY, 'Asia/Taipei')).toBe('昨天 19:20')
    expect(formatMoment('2026-10-13T11:20:00Z', TODAY, 'Asia/Taipei')).toBe('10/13 19:20')
  })

  it('以台北時間判斷日期（UTC 前一天晚上＝台北今天早上）', () => {
    expect(formatMoment('2026-10-15T23:30:00Z', TODAY, 'Asia/Taipei')).toBe('今天 07:30')
  })
})
