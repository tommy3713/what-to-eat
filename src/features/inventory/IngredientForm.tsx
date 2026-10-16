import clsx from 'clsx'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import { INGREDIENT_CATEGORIES } from '../../lib/ingredient-categories'
import type { Ingredient } from './use-ingredients'
import { saveIngredientErrorMessage, useSaveIngredient } from './use-ingredients'

/** 常用單位快捷（SPEC §3 ingredients.unit 註解） */
const COMMON_UNITS = ['g', 'ml', '顆', '片', '包', '瓶', '把', '支', '份']

type Props = {
  /** 有值＝編輯既有品項；沒有＝新增 */
  ingredient?: Ingredient
  /** 新增時預先帶入（例如食譜選擇頁的搜尋字） */
  initial?: { name?: string; seasoning?: boolean }
  backLabel?: string
  onDone: (saved: Ingredient) => void
  onCancel: () => void
}

const FIELD = 'flex flex-col gap-1.5'
const LABEL = 'text-[13px] font-medium text-muted'
const TEXT_INPUT = 'h-12 rounded-xl border border-border bg-surface px-3 text-base outline-none focus:border-primary'

function Pill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className="flex h-11 items-center">
      <span
        className={clsx(
          'flex h-9 items-center rounded-full px-3.5 text-sm',
          selected ? 'bg-primary font-bold text-white' : 'border border-border bg-surface text-text',
        )}
      >
        {children}
      </span>
    </button>
  )
}

/** 食材主檔的新增／編輯（入庫頁的「新增品項」流程，以及食譜的食材／調味料選擇頁） */
export function IngredientForm({ ingredient, initial, backLabel = '返回入庫', onDone, onCancel }: Props) {
  const save = useSaveIngredient()
  const [name, setName] = useState(ingredient?.name ?? initial?.name ?? '')
  const [category, setCategory] = useState(ingredient?.category ?? (initial?.seasoning ? '調味料' : ''))
  const [unit, setUnit] = useState(ingredient?.unit ?? '')
  const [isSeasoning, setIsSeasoning] = useState(ingredient?.is_seasoning ?? initial?.seasoning ?? false)
  const [shelfLife, setShelfLife] = useState(ingredient?.default_shelf_life_days?.toString() ?? '')

  const trimmedName = name.trim()
  const trimmedUnit = unit.trim()
  const shelfLifeValid = shelfLife.trim() === '' || /^[1-9]\d*$/.test(shelfLife.trim())
  const valid = trimmedName !== '' && category !== '' && trimmedUnit !== '' && shelfLifeValid

  function chooseCategory(next: string) {
    setCategory(next)
    // 選「調味料」時預設勾起調味料，仍可手動改
    if (next === '調味料') setIsSeasoning(true)
    else if (category === '調味料') setIsSeasoning(false)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    save.mutate(
      {
        id: ingredient?.id,
        values: {
          name: trimmedName,
          category,
          unit: trimmedUnit,
          is_seasoning: isSeasoning,
          default_shelf_life_days: shelfLife.trim() === '' ? null : Number(shelfLife),
        },
      },
      { onSuccess: onDone },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader title={ingredient ? '編輯品項' : '新增品項'} backLabel={backLabel} onBack={onCancel} />

      <div className="mx-5 mt-3 flex flex-1 flex-col gap-5 pb-6">
        <label className={FIELD}>
          <span className={LABEL}>名稱</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如 鮭魚" className={TEXT_INPUT} />
        </label>

        <fieldset className={FIELD}>
          <legend className={clsx(LABEL, 'mb-1.5')}>分類</legend>
          <div className="flex flex-wrap gap-x-2">
            {INGREDIENT_CATEGORIES.map((c) => (
              <Pill key={c} selected={category === c} onClick={() => chooseCategory(c)}>
                {c}
              </Pill>
            ))}
          </div>
        </fieldset>

        <div className={FIELD}>
          <label htmlFor="ingredient-unit" className={LABEL}>
            單位
          </label>
          <input
            id="ingredient-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="例如 g、顆、包"
            className={TEXT_INPUT}
          />
          <div className="flex flex-wrap gap-x-2">
            {COMMON_UNITS.map((u) => (
              <Pill key={u} selected={trimmedUnit === u} onClick={() => setUnit(u)}>
                {u}
              </Pill>
            ))}
          </div>
        </div>

        <label className="flex min-h-[44px] items-center gap-3">
          <input
            type="checkbox"
            checked={isSeasoning}
            onChange={(e) => setIsSeasoning(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
          <span className="flex flex-col">
            <span className="text-[15px] font-medium">這是調味料</span>
            <span className="text-[13px] text-muted">食譜只檢查有沒有，不算數量</span>
          </span>
        </label>

        <label className={FIELD}>
          <span className={LABEL}>預設保存天數（可不填）</span>
          <input
            inputMode="numeric"
            value={shelfLife}
            onChange={(e) => setShelfLife(e.target.value)}
            placeholder="例如 3"
            aria-invalid={!shelfLifeValid || undefined}
            className={clsx(TEXT_INPUT, !shelfLifeValid && 'border-danger')}
          />
          <span className={clsx('text-[13px]', shelfLifeValid ? 'text-muted' : 'text-danger-ink')}>
            {shelfLifeValid ? '入庫時會依這個天數自動帶入有效期限' : '請輸入大於 0 的整數'}
          </span>
        </label>
      </div>

      <BottomBar>
        {save.isError && (
          <p role="alert" className="text-[13px] text-danger-ink">
            {saveIngredientErrorMessage(save.error, trimmedName)}
          </p>
        )}
        <Button type="submit" disabled={!valid} loading={save.isPending}>
          {save.isPending ? '儲存中…' : '儲存品項'}
        </Button>
      </BottomBar>
    </form>
  )
}
