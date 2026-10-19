import { describe, expect, it } from 'vitest'
import type { DinerReply } from './replies'
import { dinerReplies, repliedCount, replyLabel } from './replies'

const T1 = '2026-10-19T09:40:00Z'
const T2 = '2026-10-19T09:45:00Z'
const T3 = '2026-10-19T09:50:00Z'

describe('dinerReplies', () => {
  it('三種狀態：有點、不點、還沒回，依名單順序', () => {
    const replies = dinerReplies(
      ['wife', 'mom', 'dad'],
      [
        { diner_id: 'wife', recipe_id: 'a', created_at: T1 },
        { diner_id: 'wife', recipe_id: 'b', created_at: T2 },
      ],
      [{ diner_id: 'mom', created_at: T3 }],
    )
    expect(replies).toEqual([
      { dinerId: 'wife', kind: 'ordered', count: 2, at: T2 },
      { dinerId: 'mom', kind: 'skipped', count: 0, at: T3 },
      { dinerId: 'dad', kind: 'none', count: 0, at: null },
    ])
  })

  it('同時有點的菜與不點時，以有點為準', () => {
    const [reply] = dinerReplies(
      ['wife'],
      [{ diner_id: 'wife', recipe_id: 'a', created_at: T1 }],
      [{ diner_id: 'wife', created_at: T2 }],
    )
    expect(reply).toEqual({ dinerId: 'wife', kind: 'ordered', count: 1, at: T1 })
  })

  it('同一道菜重複的列只算一道', () => {
    const [reply] = dinerReplies(
      ['wife'],
      [
        { diner_id: 'wife', recipe_id: 'a', created_at: T1 },
        { diner_id: 'wife', recipe_id: 'a', created_at: T2 },
      ],
      [],
    )
    expect(reply?.count).toBe(1)
  })

  it('不在名單裡的人（例如已移除的用餐者）不列出', () => {
    const replies = dinerReplies(['wife'], [{ diner_id: 'ghost', recipe_id: 'a', created_at: T1 }], [])
    expect(replies).toEqual([{ dinerId: 'wife', kind: 'none', count: 0, at: null }])
  })

  it('沒有用餐者時回傳空陣列', () => {
    expect(dinerReplies([], [], [])).toEqual([])
  })
})

describe('replyLabel', () => {
  const ordered: DinerReply = { dinerId: 'x', kind: 'ordered', count: 2, at: T1 }
  const skipped: DinerReply = { dinerId: 'x', kind: 'skipped', count: 0, at: T1 }
  const none: DinerReply = { dinerId: 'x', kind: 'none', count: 0, at: null }

  it('讓家人點', () => {
    expect(replyLabel(ordered, 'pick')).toBe('點了 2 道')
    expect(replyLabel(skipped, 'pick')).toBe('這餐不點')
    expect(replyLabel(none, 'pick')).toBe('還沒回')
  })

  it('我決定菜單', () => {
    expect(replyLabel(ordered, 'fixed')).toBe('加點 2 道')
    expect(replyLabel(skipped, 'fixed')).toBe('不加點')
    expect(replyLabel(none, 'fixed')).toBe('還沒回')
  })
})

describe('repliedCount', () => {
  it('有點與不點都算已回覆', () => {
    const replies = dinerReplies(
      ['wife', 'mom', 'dad'],
      [{ diner_id: 'wife', recipe_id: 'a', created_at: T1 }],
      [{ diner_id: 'mom', created_at: T2 }],
    )
    expect(repliedCount(replies)).toBe(2)
  })
})
