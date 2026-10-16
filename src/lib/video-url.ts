// 做菜影片連結（SPEC D18）。規則與資料庫 check 一致：http(s):// 開頭、不含空白。

export type VideoUrlResult = { ok: true; url: string | null } | { ok: false }

/** 解析使用者輸入的影片網址；空白＝不填（null），格式不對回傳 ok: false */
export function parseVideoUrl(input: string): VideoUrlResult {
  const trimmed = input.trim()
  if (trimmed === '') return { ok: true, url: null }
  return /^https?:\/\/\S+$/.test(trimmed) ? { ok: true, url: trimmed } : { ok: false }
}
