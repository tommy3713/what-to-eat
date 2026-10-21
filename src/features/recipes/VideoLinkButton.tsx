import clsx from 'clsx'
import { CirclePlay } from 'lucide-react'

/** 「看做菜影片」：以新視窗開啟原影片（SPEC D18） */
export function VideoLinkButton({ url, className }: { url: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={clsx(
        'flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white active:bg-primary-pressed',
        className,
      )}
    >
      <CirclePlay aria-hidden="true" size={20} strokeWidth={2} />
      看做菜影片
    </a>
  )
}
