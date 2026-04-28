'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function NoticeEditPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [initialLoading, setInitialLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ title: '', content: '', is_pinned: false })

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('notices')
      .select('title, content, is_pinned')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        if (data) setForm({ title: data.title, content: data.content, is_pinned: data.is_pinned })
        setInitialLoading(false)
      })
  }, [id])

  function set(key: 'title' | 'content') {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.title.trim()) return setError('제목을 입력해주세요.')
    if (!form.content.trim()) return setError('내용을 입력해주세요.')

    setLoading(true)
    try {
      const res = await fetch(`/api/notices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? '수정에 실패했습니다.'); return }
      router.push('/admin/notices')
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return (
      <div className="px-4 pt-6 pb-8 space-y-5 animate-pulse">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 bg-gray-200 rounded-xl" />
          <div className="h-7 w-28 bg-gray-200 rounded" />
        </div>
        <div className="h-12 bg-gray-100 rounded-xl" />
        <div className="h-48 bg-gray-100 rounded-xl" />
        <div className="h-14 bg-gray-100 rounded-xl" />
      </div>
    )
  }

  return (
    <div className="px-4 pt-6 pb-8">
      <header className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-xl text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-bold text-gray-900">공지 수정</h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="제목 *">
          <input
            type="text"
            value={form.title}
            onChange={set('title')}
            placeholder="공지 제목을 입력하세요"
            required
            className={inputClass}
          />
        </Field>

        <Field label="내용 *">
          <textarea
            value={form.content}
            onChange={set('content')}
            placeholder="공지 내용을 입력하세요"
            required
            rows={8}
            className={inputClass + ' resize-none leading-relaxed'}
          />
        </Field>

        <label className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3.5 cursor-pointer active:bg-gray-50 min-h-[44px]">
          <input
            type="checkbox"
            checked={form.is_pinned}
            onChange={e => setForm(prev => ({ ...prev, is_pinned: e.target.checked }))}
            className="w-4 h-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
          />
          <div>
            <p className="text-sm font-medium text-gray-900">상단 고정</p>
            <p className="text-xs text-gray-400 mt-0.5">목록 최상단에 표시됩니다</p>
          </div>
        </label>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-gray-900 text-white font-semibold rounded-xl min-h-[52px] active:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base mt-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              저장 중...
            </>
          ) : '수정 완료'}
        </button>
      </form>
    </div>
  )
}

const inputClass = 'w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 min-h-[44px]'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      {children}
    </div>
  )
}
