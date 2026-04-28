'use client'

import { useRouter, usePathname } from 'next/navigation'

interface Props { currentMonth: string }

export default function PaymentsMonthFilter({ currentMonth }: Props) {
  const router = useRouter()
  const pathname = usePathname()

  const [y, m] = currentMonth.split('-').map(Number)

  function shift(delta: number) {
    const d = new Date(y, m - 1 + delta, 1)
    const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    router.push(`${pathname}?month=${next}`)
  }

  const label = `${y}년 ${m}월`
  const isCurrentMonth = currentMonth === (() => {
    const n = new Date()
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`
  })()

  return (
    <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 px-4 py-3">
      <button
        onClick={() => shift(-1)}
        className="p-1.5 rounded-lg text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="이전 달"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <div className="text-center">
        <p className="text-sm font-bold text-gray-900">{label}</p>
        {isCurrentMonth && <p className="text-[10px] text-gray-400">이번 달</p>}
      </div>

      <button
        onClick={() => shift(1)}
        className="p-1.5 rounded-lg text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="다음 달"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  )
}
