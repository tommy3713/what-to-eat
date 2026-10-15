import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Recipe } from './use-recipes'

/** 已停用的食譜（收合）：點進去可重新啟用 */
export function InactiveRecipes({ recipes }: { recipes: Recipe[] }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="mt-6">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[44px] items-center gap-1 text-[13px] font-bold text-muted"
      >
        已停用的食譜（{recipes.length}）
        <ChevronDown aria-hidden="true" size={16} className={open ? 'rotate-180' : undefined} />
      </button>
      {open && (
        <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
          {recipes.map((recipe) => (
            <li key={recipe.id} className="border-t border-divider first:border-t-0">
              <Link
                to={`/chef/recipes/${recipe.id}`}
                className="flex min-h-[44px] items-center px-4 py-3 text-[15px] text-muted active:bg-bg"
              >
                {recipe.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
