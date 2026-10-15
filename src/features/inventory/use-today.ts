import { useEffect, useState } from 'react'
import { APP_TIME_ZONE } from '../../lib/constants'
import { localDate } from '../../lib/date'

function currentDate(): string {
  return localDate(new Date(), APP_TIME_ZONE)
}

/** 今天（Asia/Taipei 本地日期）；App 隔天從背景回來時會更新 */
export function useToday(): string {
  const [today, setToday] = useState(currentDate)

  useEffect(() => {
    function refresh() {
      if (document.visibilityState === 'visible') setToday(currentDate())
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  return today
}
