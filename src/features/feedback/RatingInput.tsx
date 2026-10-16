import { useId } from 'react'
import type { MouseEvent } from 'react'
import type { StarFill } from '../../lib/rating'
import { RATING_MAX, formatScore, scoreFromStar, starFill, stepScore } from '../../lib/rating'

const STAR_PATH = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z'

function Star({ fill }: { fill: StarFill }) {
  const clipId = useId()
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
      {fill === 'half' && (
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="12" height="24" />
          </clipPath>
        </defs>
      )}
      <path
        d={STAR_PATH}
        strokeWidth="1.2"
        strokeLinejoin="round"
        className={fill === 'full' ? 'fill-accent stroke-warn' : fill === 'half' ? 'fill-surface stroke-warn' : 'fill-surface stroke-muted/40'}
      />
      {fill === 'half' && <path d={STAR_PATH} className="fill-accent" clipPath={`url(#${clipId})`} />}
    </svg>
  )
}

type Props = {
  label: string
  value: number | null
  onChange: (value: number | null) => void
}

/** 評分輸入（SPEC §5.12）：點星星（左半邊＝半顆）、−／＋ 每次 0.5、可清除回未評分 */
export function RatingInput({ label, value, onChange }: Props) {
  function tapStar(index: number, e: MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    // 鍵盤觸發（detail 為 0）沒有點擊位置，當成整顆
    const leftHalf = e.detail > 0 && e.clientX - rect.left < rect.width / 2
    onChange(scoreFromStar(index, leftHalf))
  }

  const stepButton = 'flex h-11 w-12 items-center justify-center rounded-xl border border-border bg-surface text-[22px] disabled:text-muted/40'

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="flex">
          {Array.from({ length: RATING_MAX }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={(e) => tapStar(i, e)}
              aria-label={`${i + 1} 顆星`}
              className="flex h-11 w-11 items-center justify-center"
            >
              <Star fill={starFill(value, i)} />
            </button>
          ))}
        </div>
        {value === null ? (
          <span className="text-[15px] text-muted">點星星或按 ＋ 評分</span>
        ) : (
          <span aria-live="polite" className="text-2xl font-bold">
            {formatScore(value)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label="減 0.5 分"
          disabled={value === null || value === 0}
          onClick={() => onChange(stepScore(value, -1))}
          className={stepButton}
        >
          −
        </button>
        <span className="flex-1 text-center text-[13px] text-muted">
          {value === null ? '每次 0.5 分・0 到 5 分' : (
            <button type="button" onClick={() => onChange(null)} className="min-h-[44px] underline">
              清除評分
            </button>
          )}
        </span>
        <button
          type="button"
          aria-label="加 0.5 分"
          disabled={value === RATING_MAX}
          onClick={() => onChange(stepScore(value, 1))}
          className={stepButton}
        >
          ＋
        </button>
      </div>
    </div>
  )
}
