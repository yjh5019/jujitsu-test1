'use client'

import { useRouter, usePathname } from 'next/navigation'
import { useState, useTransition, useEffect } from 'react'
import { useDebouncedCallback } from 'use-debounce'

interface Tab {
  readonly label: string
  readonly value: string
}

interface Props {
  tabs: readonly Tab[]
  currentStatus: string
  currentQ: string
}

export default function MembersFilterBar({ tabs, currentStatus, currentQ }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  const [searchValue, setSearchValue] = useState(currentQ)

  useEffect(() => { setSearchValue(currentQ) }, [currentQ])

  function buildUrl(status: string, q: string) {
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (q.trim()) params.set('q', q.trim())
    const qs = params.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    startTransition(() => router.push(buildUrl(currentStatus, value)))
  }, 350)

  function handleStatusChange(value: string) {
    startTransition(() => router.push(buildUrl(value, searchValue)))
  }

  return (
    <div className="space-y-3">
      {/* 검색 */}
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
        </svg>
        <input
          type="search"
          value={searchValue}
          onChange={(e) => { setSearchValue(e.target.value); debouncedSearch(e.target.value) }}
          placeholder="이름 또는 전화번호 검색"
          className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
        />
        {isPending && (
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
      </div>

      {/* 상태 탭 */}
      <div className="flex gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleStatusChange(tab.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors min-h-[36px] ${
              currentStatus === tab.value
                ? 'bg-gray-900 text-white'
                : 'bg-white text-gray-500 border border-gray-200 active:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  )
}
