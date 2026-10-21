import { SquarePen } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { Notice } from '../../components/ui/Notice'
import { missingFor } from '../../lib/makeable'
import { useRecipeRatings } from '../feedback/use-feedback'
import { useInventory } from '../inventory/use-inventory'
import { useToday } from '../inventory/use-today'
import type { EditReturnState } from './recipe-draft'
import { RecipeDetail } from './RecipeDetail'
import { useRecipe } from './use-recipes'

const ORDERS_PATH = '/chef/orders'

/** /chef/orders/recipes/:id：從訂單頁看食譜，唯讀（SPEC D21） */
export function RecipeViewPage() {
  const { id } = useParams()
  const location = useLocation()
  const today = useToday()
  const recipe = useRecipe(id)
  const inventory = useInventory()
  const ratings = useRecipeRatings(id ? [id] : [])

  const editState: EditReturnState = { returnTo: location.pathname }
  const editLink = recipe.data && (
    <Link
      to={`/chef/recipes/${recipe.data.id}`}
      state={editState}
      className="flex h-11 items-center gap-1 px-3 text-sm font-bold text-primary"
    >
      <SquarePen aria-hidden="true" size={16} strokeWidth={2} />
      編輯
    </Link>
  )

  function content() {
    if (recipe.isPending || inventory.isPending) return <InlineStatus kind="loading" />
    if (recipe.isError || inventory.isError) {
      return (
        <InlineStatus
          kind="error"
          message="讀取食譜失敗。"
          onRetry={() => {
            void recipe.refetch()
            void inventory.refetch()
          }}
        />
      )
    }
    if (!recipe.data) return <InlineStatus kind="empty" title="找不到這道食譜" />

    // 評分讀取失敗不擋整頁，當作尚無評分
    const rating = ratings.isPending ? undefined : (ratings.data?.get(recipe.data.id) ?? null)
    return (
      <>
        {!recipe.data.is_active && (
          <Notice className="mx-5 mt-2" title="這道食譜已停用">
            不會出現在之後的菜單上。
          </Notice>
        )}
        <RecipeDetail recipe={recipe.data} missing={missingFor(recipe.data, inventory.data, today)} rating={rating} />
      </>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col pb-[max(env(safe-area-inset-bottom),32px)] pt-safe-top">
      <BackHeader title="食譜" to={ORDERS_PATH} backLabel="返回訂單" right={editLink} />
      {content()}
    </div>
  )
}
