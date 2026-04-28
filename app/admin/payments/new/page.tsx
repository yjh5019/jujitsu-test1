'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface MemberOption {
  id: string
  name: string
  belt: string
  payment_type: string
}

const BELT_KO: Record<string, string> = {
  white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
}

export default function NewPaymentPage() {
  const router = useRouter()
  const [members, setMembers] = useState<MemberOption[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const today = new Date().toISOString().split('T')[0]
  const nextMonth = (() => {
    const d = new Date()
    d.setMonth(d.getMonth() + 1)
    return d.toISOString().split('T')[0]
  })()

  const [form, setForm] = useState({
    member_id: '',
    amount: '',
    payment_type: 'card',
    paid_at: today,
    expires_at: nextMonth,
  })

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('members')
      .select('id, name, belt, payment_type')
      .eq('status', 'active')
      .order('name')
      .then(({ data }) => setMembers(data ?? []))
  }, [])

  // 회원 선택 시 결제방식 자동 설정
  function handleMemberChange(memberId: string) {
    const member = members.find(m => m.id === memberId)
    setForm(prev => ({
      ...prev,
      member_id: memberId,
      payment_type: member?.payment_type ?? 'card',
    }))
  }

  function set(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!form.member_id) return setError('회원을 선택해주세요.')
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0)
      return setError('올바른 금액을 입력해주세요.')
    if (new Date(form.expires_at) <= new Date(form.paid_at))
      return setError('만료일은 결제일 이후여야 합니다.')

    setLoading(true)
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? '등록에 실패했습니다.'); return }
      router.push('/admin/payments')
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
        <h1 className="text-xl font-bold text-gray-900">결제 등록</h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 회원 선택 */}
        <Field label="회원 *">
          <select
            value={form.member_id}
            onChange={e => handleMemberChange(e.target.value)}
            required
            className={inputClass}
          >
            <option value="">회원 선택</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>
                {m.name} ({BELT_KO[m.belt] ?? m.belt})
              </option>
            ))}
          </select>
        </Field>

        {/* 금액 */}
        <Field label="금액 *">
          <div className="relative">
            <input
              type="number"
              value={form.amount}
              onChange={set('amount')}
              placeholder="180000"
              min={1}
              required
              className={inputClass + ' pr-10'}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">원</span>
          </div>
          <div className="flex gap-2 mt-2">
            {[160000, 180000].map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => setForm(prev => ({ ...prev, amount: String(preset) }))}
                className="px-3 py-1.5 text-xs font-medium bg-gray-100 text-gray-600 rounded-lg active:bg-gray-200"
              >
                {(preset / 10000)}만원
              </button>
            ))}
          </div>
        </Field>

        {/* 결제 방식 */}
        <Field label="결제 방식">
          <div className="flex gap-3">
            {(['card', 'transfer'] as const).map(type => (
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

        {/* 결제일 */}
        <Field label="결제일 *">
          <input type="date" value={form.paid_at} onChange={set('paid_at')} required className={inputClass} />
        </Field>

        {/* 만료일 */}
        <Field label="만료일 *">
          <input type="date" value={form.expires_at} onChange={set('expires_at')} required className={inputClass} />
        </Field>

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
