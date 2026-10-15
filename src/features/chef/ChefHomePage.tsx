import { formatHeaderDate } from '../../lib/date'
import { useToday } from '../inventory/use-today'
import { ExpiringSection } from './ExpiringSection'

/** /chef 首頁（M1：快過期清單；點餐與回饋入口在 M3、M4 加上） */
export function ChefHomePage() {
  const today = useToday()

  return (
    <>
      <header className="flex flex-col gap-1 px-5 pt-7">
        <p className="text-sm text-muted">{formatHeaderDate(today)}</p>
        <h1 className="text-[26px] font-bold">這餐吃什麼？</h1>
      </header>
      <ExpiringSection today={today} />
    </>
  )
}
