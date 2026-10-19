import type { OrderMode } from './order-session'

// 家人回覆（SPEC D20）：每位用餐者對一張單只有三種狀態

export type ReplyKind = 'none' | 'ordered' | 'skipped'

export type DinerReply = {
  dinerId: string
  kind: ReplyKind
  /** 點（或加點）了幾道；不是 ordered 時為 0 */
  count: number
  /** 最後送出的時間（ISO 字串）；還沒回為 null */
  at: string | null
}

export type ReplyItem = { diner_id: string; recipe_id: string; created_at: string }
export type ReplySkip = { diner_id: string; created_at: string }

function later(a: string | null, b: string): string {
  return a === null || Date.parse(b) > Date.parse(a) ? b : a
}

/**
 * 依用餐者名單（順序即顯示順序）算出每個人的回覆。
 * 有點的菜就算「有點」，即使資料庫裡同時殘留不點（理論上互斥）。
 */
export function dinerReplies(
  dinerIds: readonly string[],
  items: readonly ReplyItem[],
  skips: readonly ReplySkip[],
): DinerReply[] {
  return dinerIds.map((dinerId): DinerReply => {
    const mine = items.filter((i) => i.diner_id === dinerId)
    if (mine.length > 0) {
      const at = mine.reduce<string | null>((acc, i) => later(acc, i.created_at), null)
      return { dinerId, kind: 'ordered', count: new Set(mine.map((i) => i.recipe_id)).size, at }
    }
    const skip = skips.find((s) => s.diner_id === dinerId)
    if (skip) return { dinerId, kind: 'skipped', count: 0, at: skip.created_at }
    return { dinerId, kind: 'none', count: 0, at: null }
  })
}

/** 卡片與推播上的文字：pick「點了 N 道／這餐不點」，fixed「加點 N 道／不加點」 */
export function replyLabel(reply: DinerReply, mode: OrderMode): string {
  switch (reply.kind) {
    case 'ordered':
      return mode === 'fixed' ? `加點 ${reply.count} 道` : `點了 ${reply.count} 道`
    case 'skipped':
      return mode === 'fixed' ? '不加點' : '這餐不點'
    case 'none':
      return '還沒回'
  }
}

export function repliedCount(replies: readonly DinerReply[]): number {
  return replies.filter((r) => r.kind !== 'none').length
}
