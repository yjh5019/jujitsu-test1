'use client'

import { useEffect } from 'react'

export default function DashboardError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
      <div className="text-4xl mb-4">⚠️</div>
      <h2 className="text-lg font-bold text-gray-900 mb-2">데이터를 불러오지 못했습니다</h2>
      <p className="text-sm text-gray-500 mb-6">
        잠시 후 다시 시도해주세요.
      </p>
      <button
        onClick={unstable_retry}
        className="px-6 py-3 bg-gray-900 text-white text-sm font-medium rounded-xl active:bg-gray-700 min-h-[44px]"
      >
        다시 시도
      </button>
    </div>
  )
}
