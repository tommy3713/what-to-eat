import { Plus } from 'lucide-react'
import { Button } from '../../components/ui/Button'

/** 選擇頁搜尋不到時，直接新增這個品項 */
export function NewIngredientButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <Button variant="outline" icon={<Plus aria-hidden="true" className="h-5 w-5" />} onClick={onClick} className="mt-3">
      新增「{name}」
    </Button>
  )
}
