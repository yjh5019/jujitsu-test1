'use client'

import { useState } from 'react'

interface TrialFormProps {
  gymSlug: string
  gymName: string
}

export default function TrialForm({ gymSlug, gymName }: TrialFormProps) {
  const [form, setForm] = useState({ name: '', phone: '', message: '' })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function set(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!form.name.trim()) return setError('이름을 입력해주세요.')
    if (!form.phone.trim()) return setError('전화번호를 입력해주세요.')
    if (!/^01[0-9]{8,9}$/.test(form.phone.replace(/-/g, ''))) {
      return setError('올바른 전화번호를 입력해주세요. (예: 01012345678)')
    }

    setLoading(true)
    try {
      const res = await fetch('/api/trial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gymSlug, ...form }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? '신청에 실패했습니다.'); return }
      setSubmitted(true)
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-10">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-black text-gray-900 mb-2">신청이 완료됐습니다!</h2>
        <p className="text-sm text-gray-500 leading-relaxed">
          {gymName}에서<br />빠른 시일 내에 연락드리겠습니다.
        </p>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-xl font-black text-gray-900 mb-1">무료 체험 신청</h2>
      <p className="text-sm text-gray-500 mb-6 leading-relaxed">
        이름과 연락처를 남겨주시면<br />도장에서 직접 연락드립니다.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="이름 *">
          <input
            type="text"
            value={form.name}
            onChange={set('name')}
            placeholder="홍길동"
            required
            className={inputClass}
          />
        </Field>

        <Field label="전화번호 *">
          <input
            type="tel"
            value={form.phone}
            onChange={set('phone')}
            placeholder="01012345678"
            required
            className={inputClass}
          />
        </Field>

        <Field label="메시지 (선택)">
          <textarea
            value={form.message}
            onChange={set('message')}
            placeholder="운동 경험이나 문의사항을 자유롭게 남겨주세요."
            rows={4}
            className={inputClass + ' resize-none leading-relaxed'}
          />
        </Field>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-gray-900 text-white font-bold rounded-2xl min-h-[56px] active:bg-gray-700 disabled:opacity-50 flex items-center justify-center gap-2 text-base mt-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              신청 중...
            </>
          ) : '체험 신청하기'}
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
