import { describe, expect, it } from 'vitest'
import { parseVideoUrl } from './video-url'

describe('parseVideoUrl', () => {
  it('空白視為不填', () => {
    expect(parseVideoUrl('')).toEqual({ ok: true, url: null })
    expect(parseVideoUrl('   ')).toEqual({ ok: true, url: null })
  })

  it('接受 http、https 網址並去掉頭尾空白', () => {
    expect(parseVideoUrl(' https://www.instagram.com/reel/Da2l1I7vHG0/ ')).toEqual({
      ok: true,
      url: 'https://www.instagram.com/reel/Da2l1I7vHG0/',
    })
    expect(parseVideoUrl('http://example.com/v')).toEqual({ ok: true, url: 'http://example.com/v' })
  })

  it('拒絕沒有 http(s) 開頭、只有協定或中間有空白的網址', () => {
    expect(parseVideoUrl('www.instagram.com/reel/abc')).toEqual({ ok: false })
    expect(parseVideoUrl('javascript:alert(1)')).toEqual({ ok: false })
    expect(parseVideoUrl('https://')).toEqual({ ok: false })
    expect(parseVideoUrl('https://a.com/x y')).toEqual({ ok: false })
  })
})
