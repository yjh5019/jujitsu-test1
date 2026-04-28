'use client'

import { useEffect } from 'react'

export default function GymLandingError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => { console.error(error) }, [error])

  return (
    <div className="max-w-[390px] mx-auto min-h-screen bg-gray-50 flex flex-col items-center justify-center px-6 text-center">
      <p className="text-5xl mb-4">🥋</p>
      <h2 className="text-lg font-bold text-gray-900 mb-2">페이지를 불러오지 못했습니다</h2>
      <p className="text-sm text-gray-500 mb-6">잠시 후 다시 시도해주세요.</p>
      <button
        onClick={reset}
        className="px-6 py-3 bg-gray-900 text-white text-sm font-medium rounded-xl active:bg-gray-700 min-h-[44px]"
      >
        다시 시도
      </button>
    </div>
  )
}
