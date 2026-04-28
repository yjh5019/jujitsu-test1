'use client'

import { useState } from 'react'
import Link from 'next/link'

export interface NoticeItem {
  id: string
  title: string
  content: string
  is_pinned: boolean
  created_at: string
  updated_at: string
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

export function NoticeListSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl p-4 border border-gray-100">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-4 w-8 bg-gray-200 rounded-full" />
            <div className="h-4 w-40 bg-gray-200 rounded" />
          </div>
          <div className="h-3 w-24 bg-gray-100 rounded" />
        </div>
      ))}
    </div>
  )
}

export default function NoticeList({ initial }: { initial: NoticeItem[] }) {
  const [notices, setNotices] = useState(initial)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [pinningId, setPinningId] = useState<string | null>(null)

  async function handleDelete(id: string) {
    if (!confirm('공지사항을 삭제하시겠습니까?')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/notices/${id}`, { method: 'DELETE' })
      if (res.ok) setNotices(prev => prev.filter(n => n.id !== id))
    } finally {
      setDeletingId(null)
    }
  }

  async function handlePinToggle(notice: NoticeItem) {
    setPinningId(notice.id)
    try {
      const res = await fetch(`/api/notices/${notice.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_pinned: !notice.is_pinned }),
      })
      if (res.ok) {
        const { notice: updated } = await res.json()
        setNotices(prev =>
          prev.map(n => n.id === notice.id ? updated : n)
            .sort((a, b) => {
              if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
              return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            })
        )
      }
    } finally {
      setPinningId(null)
    }
  }

  if (notices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-3xl mb-3">📢</p>
        <p className="text-sm text-gray-500">등록된 공지사항이 없습니다.</p>
        <Link
          href="/admin/notices/new"
          className="mt-4 px-5 py-2.5 bg-gray-900 text-white text-sm font-medium rounded-xl active:bg-gray-700 min-h-[44px] flex items-center"
        >
          첫 공지 작성하기
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {notices.map(notice => (
        <div
          key={notice.id}
          className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                {notice.is_pinned && (
                  <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 bg-gray-900 text-white rounded-full">
                    고정
                  </span>
                )}
                <p className="text-sm font-semibold text-gray-900 truncate">{notice.title}</p>
              </div>
              <p className="text-xs text-gray-400">{formatDate(notice.created_at)}</p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* 핀 토글 */}
              <button
                onClick={() => handlePinToggle(notice)}
                disabled={pinningId === notice.id}
                className={`p-2 rounded-xl min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors ${
                  notice.is_pinned ? 'text-gray-900 bg-gray-100' : 'text-gray-400 active:bg-gray-100'
                }`}
                title={notice.is_pinned ? '고정 해제' : '상단 고정'}
              >
                <svg className="w-4 h-4" fill={notice.is_pinned ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>

              {/* 수정 */}
              <Link
                href={`/admin/notices/${notice.id}/edit`}
                className="p-2 rounded-xl text-gray-400 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </Link>

              {/* 삭제 */}
              <button
                onClick={() => handleDelete(notice.id)}
                disabled={deletingId === notice.id}
                className="p-2 rounded-xl text-red-400 active:bg-red-50 min-h-[44px] min-w-[44px] flex items-center justify-center disabled:opacity-40"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>

          {/* 내용 미리보기 */}
          <p className="mt-2 text-xs text-gray-500 line-clamp-2 leading-relaxed">
            {notice.content}
          </p>
        </div>
      ))}
    </div>
  )
}
