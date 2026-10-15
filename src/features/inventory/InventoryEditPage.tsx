import { useParams } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { InventoryEditForm } from './InventoryEditForm'
import { useInventoryItem } from './use-inventory'

/** /chef/inventory/:id：編輯／刪除批次 */
export function InventoryEditPage() {
  const { id = '' } = useParams()
  const item = useInventoryItem(id)

  if (item.isPending) return <FullScreenStatus kind="loading" />
  if (item.isError) {
    return <FullScreenStatus kind="error" message="讀取庫存失敗。" onRetry={() => void item.refetch()} />
  }
  if (!item.data) {
    return (
      <div className="flex min-h-dvh flex-col pt-safe-top">
        <BackHeader title="編輯庫存" to="/chef/inventory" backLabel="返回冰箱" />
        <InlineStatus kind="empty" title="找不到這筆庫存" detail="可能已經刪除了。" />
      </div>
    )
  }
  // key：資料重新讀取後以新值重設表單
  return <InventoryEditForm key={item.data.updated_at} item={item.data} />
}
