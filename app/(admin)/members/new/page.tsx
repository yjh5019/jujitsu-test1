'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const BELTS = [
  { value: 'white', label: '화이트' },
  { value: 'blue', label: '블루' },
  { value: 'purple', label: '퍼플' },
  { value: 'brown', label: '브라운' },
  { value: 'black', label: '블랙' },
]

export default function NewMemberPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    phone: '',
    belt: 'white',
    payment_type: 'card',
    joined_at: new Date().toISOString().split('T')[0],
  })

  function set(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }))
  }

  // 만료일 미리보기
  const expiryPreview = (() => {
    if (!form.joined_at) return ''
    const d = new Date(form.joined_at)
    d.setMonth(d.getMonth() + 1)
    return d.toISOString().split('T')[0]
  })()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    // 클라이언트 유효성 검사
    if (!form.name.trim()) return setError('이름을 입력해주세요.')
    if (!form.phone.trim()) return setError('전화번호를 입력해주세요.')
    const cleaned = form.phone.replace(/-/g, '')
    if (!/^01[0-9]{8,9}$/.test(cleaned)) return setError('올바른 전화번호 형식이 아닙니다. (예: 010-1234-5678)')

    setLoading(true)
    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? '등록에 실패했습니다.'); return }
      router.push('/admin/members')
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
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
        <h1 className="text-xl font-bold text-gray-900">회원 등록</h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="이름 *">
          <input
            type="text" value={form.name} onChange={set('name')}
            placeholder="홍길동" required
            className={inputClass}
          />
        </Field>

        <Field label="전화번호 *">
          <input
            type="tel" value={form.phone} onChange={set('phone')}
            placeholder="010-0000-0000" required
            className={inputClass}
          />
        </Field>

        <Field label="벨트">
          <select value={form.belt} onChange={set('belt')} className={inputClass}>
            {BELTS.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
        </Field>

        <Field label="결제 방식">
          <div className="flex gap-3">
            {(['card', 'transfer'] as const).map((type) => (
              <label
                key={type}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border cursor-pointer transition-colors min-h-[44px] ${
                  form.payment_type === type
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-200 bg-white text-gray-700'
                }`}
              >
                <input
                  type="radio" name="payment_type" value={type}
                  checked={form.payment_type === type}
                  onChange={set('payment_type')}
                  className="sr-only"
                />
                <span className="text-sm font-medium">{type === 'card' ? '💳 카드' : '🏦 계좌이체'}</span>
              </label>
            ))}
          </div>
        </Field>

        <Field label="수강 시작일 *">
          <input
            type="date" value={form.joined_at} onChange={set('joined_at')}
            required className={inputClass}
          />
          {expiryPreview && (
            <p className="mt-1.5 text-xs text-gray-400">
              첫 결제 만료일: <span className="font-medium text-gray-600">{expiryPreview}</span>
            </p>
          )}
        </Field>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <button
          type="submit" disabled={loading}
          className="w-full py-3.5 bg-gray-900 text-white font-semibold rounded-xl min-h-[52px] active:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base mt-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              등록 중...
            </>
          ) : '등록 완료'}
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
