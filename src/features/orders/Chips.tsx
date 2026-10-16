import clsx from 'clsx'

const CHIP = 'shrink-0 self-start rounded-full px-2.5 py-[3px] text-xs font-bold'

/** 建議優先吃（使用了快到期食材，SPEC §5.5） */
export function ExpiringChip() {
  return <span className={clsx(CHIP, 'bg-warn-soft text-warn-ink')}>建議優先吃</span>
}

/** 廚師端缺料標示：「缺料：牛排、黑胡椒」或只寫「缺料」 */
export function ShortChip({ names }: { names?: readonly string[] }) {
  return (
    <span className={clsx(CHIP, 'bg-danger-soft text-danger-ink')}>
      {names && names.length > 0 ? `缺料：${names.join('、')}` : '缺料'}
    </span>
  )
}
