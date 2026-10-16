import { describe, expect, it } from 'vitest'
import type { FefoBatch } from './fefo'
import { fefoPrefill } from './fefo'

const TODAY = '2026-10-16'

function batch(id: string, quantity: number, expires_on: string): FefoBatch {
  return { id, quantity, expires_on }
}

describe('fefoPrefill', () => {
  it('單一批次足夠：只扣需要的量', () => {
    expect(fefoPrefill(300, [batch('a', 500, '2026-10-18')], TODAY)).toEqual({
      allocations: [{ batchId: 'a', amount: 300 }],
      total: 300,
      short: 0,
    })
  })

  it('先扣最早到期的批次，跨批次累計', () => {
    const batches = [batch('late', 4, '2026-11-01'), batch('early', 2, '2026-10-18')]
    expect(fefoPrefill(3, batches, TODAY)).toEqual({
      allocations: [
        { batchId: 'early', amount: 2 },
        { batchId: 'late', amount: 1 },
      ],
      total: 3,
      short: 0,
    })
  })

  it('剛好用完前面的批次時，不會動到後面的批次', () => {
    const batches = [batch('a', 2, '2026-10-17'), batch('b', 5, '2026-10-20')]
    expect(fefoPrefill(2, batches, TODAY).allocations).toEqual([{ batchId: 'a', amount: 2 }])
  })

  it('庫存不足：預填全部有效庫存，並回傳差額', () => {
    const batches = [batch('a', 100, '2026-10-17'), batch('b', 50, '2026-10-20')]
    expect(fefoPrefill(300, batches, TODAY)).toEqual({
      allocations: [
        { batchId: 'a', amount: 100 },
        { batchId: 'b', amount: 50 },
      ],
      total: 150,
      short: 150,
    })
  })

  it('完全沒有庫存：不扣任何批次，差額為所需數量', () => {
    expect(fefoPrefill(2, [], TODAY)).toEqual({ allocations: [], total: 0, short: 2 })
  })

  it('已過期與數量為 0 的批次不扣；今天到期的仍可扣', () => {
    const batches = [
      batch('expired', 10, '2026-10-15'),
      batch('empty', 0, '2026-10-16'),
      batch('today', 1, '2026-10-16'),
      batch('later', 10, '2026-10-25'),
    ]
    expect(fefoPrefill(3, batches, TODAY).allocations).toEqual([
      { batchId: 'today', amount: 1 },
      { batchId: 'later', amount: 2 },
    ])
  })

  it('小數不產生浮點誤差', () => {
    const batches = [batch('a', 0.1, '2026-10-17'), batch('b', 0.2, '2026-10-18')]
    expect(fefoPrefill(0.3, batches, TODAY)).toEqual({
      allocations: [
        { batchId: 'a', amount: 0.1 },
        { batchId: 'b', amount: 0.2 },
      ],
      total: 0.3,
      short: 0,
    })
  })
})
