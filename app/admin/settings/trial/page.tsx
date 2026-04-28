'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface TrialRequest {
  id: string
  name: string
  phone: string
  message: string | null
  status: 'pending' | 'contacted' | 'registered' | 'dropped'
  requested_at: string
}

const STATUS_TABS = [
  { value: '', label: '전체' },
  { value: 'pending', label: '대기' },
  { value: 'contacted', label: '연락완료' },
  { value: 'registered', label: '등록완료' },
  { value: 'dropped', label: '미등록' },
] as const

const STATUS_LABEL: Record<string, string> = {
  pending: '대기',
  contacted: '연락완료',
  registered: '등록완료',
  dropped: '미등록',
}

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-orange-50 text-orange-600',
  contacted: 'bg-blue-50 text-blue-600',
  registered: 'bg-green-50 text-green-600',
  dropped: 'bg-gray-100 text-gray-400',
}

const NEXT_STATUS: Record<string, TrialRequest['status'][]> = {
  pending: ['contacted', 'registered', 'dropped'],
  contacted: ['registered', 'dropped', 'pending'],
  registered: ['dropped', 'pending'],
  dropped: ['pending', 'contacted'],
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ko-KR', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function TrialManagementPage() {
  const router = useRouter()
  const [trials, setTrials] = useState<TrialRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [openActionId, setOpenActionId] = useState<string | null>(null)

  const fetchTrials = useCallback(async (status: string) => {
    setLoading(true)
    try {
      const url = status ? `/api/trial?status=${status}` : '/api/trial'
      const res = await fetch(url)
      const data = await res.json()
      setTrials(data.trials ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTrials(activeTab)
  }, [activeTab, fetchTrials])

  async function updateStatus(id: string, newStatus: TrialRequest['status']) {
    setUpdatingId(id)
    setOpenActionId(null)
    try {
      const res = await fetch(`/api/trial/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        if (activeTab && activeTab !== newStatus) {
          setTrials(prev => prev.filter(t => t.id !== id))
        } else {
          const { trial } = await res.json()
          setTrials(prev => prev.map(t => t.id === id ? trial : t))
        }
      }
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="px-4 pt-6 pb-8 space-y-4">
      <header className="flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-xl text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-bold text-gray-900">체험 신청 관리</h1>
      </header>

      {/* 상태 탭 */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {STATUS_TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors min-h-[36px] ${
              activeTab === tab.value
                ? 'bg-gray-900 text-white'
                : 'bg-white text-gray-600 border border-gray-200 active:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 목록 */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl" />
          ))}
        </div>
      ) : trials.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-3xl mb-3">📋</p>
          <p className="text-sm text-gray-400">신청 내역이 없습니다.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {trials.map(trial => (
            <div
              key={trial.id}
              className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-bold text-gray-900">{trial.name}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLE[trial.status]}`}>
                      {STATUS_LABEL[trial.status]}
                    </span>
                  </div>
                  <a
                    href={`tel:${trial.phone}`}
                    className="text-xs text-gray-500 active:underline"
                  >
                    {trial.phone}
                  </a>
                </div>
                <p className="shrink-0 text-[10px] text-gray-400">{formatDate(trial.requested_at)}</p>
              </div>

              {trial.message && (
                <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2 mb-3 leading-relaxed line-clamp-2">
                  {trial.message}
                </p>
              )}

              {/* 상태 변경 */}
              <div className="relative">
                <button
                  onClick={() => setOpenActionId(openActionId === trial.id ? null : trial.id)}
                  disabled={updatingId === trial.id}
                  className="w-full py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-xl active:bg-gray-200 disabled:opacity-50 min-h-[36px] flex items-center justify-center gap-1"
                >
                  {updatingId === trial.id ? '변경 중...' : '상태 변경'}
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {openActionId === trial.id && (
                  <div className="absolute bottom-10 left-0 right-0 bg-white rounded-2xl border border-gray-200 shadow-lg z-10 overflow-hidden">
                    {NEXT_STATUS[trial.status].map(s => (
                      <button
                        key={s}
                        onClick={() => updateStatus(trial.id, s)}
                        className="w-full px-4 py-3 text-sm text-left text-gray-700 active:bg-gray-50 border-b border-gray-100 last:border-0 flex items-center gap-2"
                      >
                        <span className={`w-2 h-2 rounded-full ${
                          s === 'pending' ? 'bg-orange-400' :
                          s === 'contacted' ? 'bg-blue-400' :
                          s === 'registered' ? 'bg-green-400' : 'bg-gray-300'
                        }`} />
                        {STATUS_LABEL[s]}(으)로 변경
                      </button>
                    ))}
                    <button
                      onClick={() => setOpenActionId(null)}
                      className="w-full px-4 py-3 text-sm text-gray-400 active:bg-gray-50"
                    >
                      취소
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
