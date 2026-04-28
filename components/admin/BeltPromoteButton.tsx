'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const BELTS = ['white', 'blue', 'purple', 'brown', 'black'] as const
const BELT_KO: Record<string, string> = {
  white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
}

interface Props {
  memberId: string
  currentBelt: string
  currentDegree: number
}

export default function BeltPromoteButton({ memberId, currentBelt, currentDegree }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [belt, setBelt] = useState(currentBelt)
  const [degree, setDegree] = useState(0)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const nextBeltIdx = BELTS.indexOf(currentBelt as typeof BELTS[number]) + 1
  const defaultNextBelt = BELTS[Math.min(nextBeltIdx, BELTS.length - 1)]

  function handleOpen() {
    setBelt(defaultNextBelt)
    setDegree(0)
    setNote('')
    setError('')
    setOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch(`/api/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ _action: 'promote', belt, degree, note }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? '승급 처리에 실패했습니다.'); return }

      setOpen(false)
      router.refresh()
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={handleOpen}
        className="w-full py-3 bg-white border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl active:bg-gray-50 min-h-[44px] flex items-center justify-center gap-2"
      >
        <span>🥋</span> 벨트 승급 처리
      </button>

      {/* 승급 모달 */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-[390px] bg-white rounded-t-3xl px-5 pt-6 pb-8 z-10">
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-6" />
            <h3 className="text-lg font-bold text-gray-900 mb-5">벨트 승급</h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">벨트 선택</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {BELTS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBelt(b)}
                      className={`py-2 text-xs font-medium rounded-xl border transition-colors min-h-[44px] ${
                        belt === b
                          ? 'bg-gray-900 text-white border-gray-900'
                          : 'bg-white text-gray-600 border-gray-200 active:bg-gray-50'
                      }`}
                    >
                      {BELT_KO[b]}
                    </button>
                  ))}
                </div>
              </div>

              {belt === 'black' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">단수</label>
                  <select
                    value={degree}
                    onChange={(e) => setDegree(Number(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  >
                    {[0,1,2,3,4,5,6,7,8,9].map(d => (
                      <option key={d} value={d}>{d === 0 ? '단수 없음' : `${d}단`}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">메모 (선택)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="예: 대회 입상 후 승급"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 min-h-[44px]"
                />
              </div>

              {error && (
                <p className="text-sm text-red-500 bg-red-50 rounded-xl px-4 py-3">{error}</p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-700 text-sm font-medium rounded-xl min-h-[44px] active:bg-gray-200"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 bg-gray-900 text-white text-sm font-semibold rounded-xl min-h-[44px] active:bg-gray-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : '승급 완료'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
