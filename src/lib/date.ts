// 本地日期工具。日期一律用 'YYYY-MM-DD' 字串（與資料庫 date 型別相同），
// 以 UTC 計算天數差，避免夏令時間與時區造成差一天。

const DAY_MS = 24 * 60 * 60 * 1000

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

function parse(date: string): { y: number; m: number; d: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) throw new Error(`日期格式錯誤：${date}`)
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) }
}

function toUtc(date: string): number {
  const { y, m, d } = parse(date)
  return Date.UTC(y, m - 1, d)
}

function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** 某個時間點在指定時區的本地日期 */
export function localDate(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * DAY_MS)
}

/** a − b 的天數 */
export function diffDays(a: string, b: string): number {
  return Math.round((toUtc(a) - toUtc(b)) / DAY_MS)
}

/** 清單用的短日期：同一年顯示 10/12，不同年顯示 2027/06/05 */
export function formatShortDate(date: string, today: string): string {
  const { y, m, d } = parse(date)
  if (y === parse(today).y) return `${m}/${d}`
  return `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`
}

/** 首頁標題日期：10 月 13 日　週二 */
export function formatHeaderDate(date: string): string {
  const { m, d } = parse(date)
  const weekday = WEEKDAYS[new Date(toUtc(date)).getUTCDay()]
  return `${m} 月 ${d} 日　週${weekday}`
}

/** 時間點在指定時區的「時:分」，例：17:42 */
export function formatClock(timestamp: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(timestamp),
  )
}

/** 回饋時間：今天 19:20／昨天 19:20／10/14 19:20（today 為同一時區的本地日期） */
export function formatMoment(timestamp: string, today: string, timeZone: string): string {
  const clock = formatClock(timestamp, timeZone)
  const date = localDate(new Date(timestamp), timeZone)
  const days = diffDays(today, date)
  if (days === 0) return `今天 ${clock}`
  if (days === 1) return `昨天 ${clock}`
  return `${formatShortDate(date, today)} ${clock}`
}
