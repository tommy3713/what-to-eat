import { useLocation, useNavigate } from 'react-router'

/** 選擇頁返回編輯頁：有上一頁就退回（不多疊一層歷史），直接開啟的則導到上一層 */
export function usePickerBack(): () => void {
  const navigate = useNavigate()
  const location = useLocation()
  return () => {
    if (location.key !== 'default') void navigate(-1)
    else void navigate('..', { relative: 'path' })
  }
}
