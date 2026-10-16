import { CirclePlay } from 'lucide-react'
import { parseVideoUrl } from '../../lib/video-url'

type Props = {
  value: string
  onChange: (value: string) => void
}

/** 做菜影片連結（SPEC D18）：有合法網址時顯示「看做菜影片」，以新視窗開啟 */
export function RecipeVideoField({ value, onChange }: Props) {
  const parsed = parseVideoUrl(value)
  const url = parsed.ok ? parsed.url : null

  return (
    <div className="mx-5 mt-2 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3">
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white active:bg-primary-pressed"
        >
          <CirclePlay aria-hidden="true" size={20} strokeWidth={2} />
          看做菜影片
        </a>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-muted">影片連結</span>
        <input
          type="url"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="貼上 Instagram 或 YouTube 網址"
          className="h-12 rounded-xl border border-border bg-surface px-3.5 text-base outline-none focus:border-primary"
        />
      </label>
      {!parsed.ok && <p className="text-[13px] text-danger-ink">要以 http:// 或 https:// 開頭</p>}
    </div>
  )
}
