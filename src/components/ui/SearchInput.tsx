import { Search } from 'lucide-react'

type Props = {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

// 輸入框字級至少 16px，否則 iOS 會在聚焦時自動放大畫面
export function SearchInput({ value, onChange, placeholder }: Props) {
  return (
    <label className="flex h-11 items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 focus-within:border-primary">
      <Search aria-hidden="true" size={18} strokeWidth={1.8} className="shrink-0 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
      />
    </label>
  )
}
