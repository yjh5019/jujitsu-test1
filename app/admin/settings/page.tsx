'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface GymData {
  id: string
  name: string
  slug: string
  phone: string | null
  address: string | null
  monthly_fee_card: number
  monthly_fee_transfer: number
  kakao_channel_id: string | null
}

export default function SettingsPage() {
  const router = useRouter()
  const [gym, setGym] = useState<GymData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    monthly_fee_card: '180000',
    monthly_fee_transfer: '160000',
    kakao_channel_id: '',
  })

  useEffect(() => {
    fetch('/api/gym')
      .then(r => r.json())
      .then(data => {
        if (data.gym) {
          setGym(data.gym)
          setForm({
            name: data.gym.name ?? '',
            phone: data.gym.phone ?? '',
            address: data.gym.address ?? '',
            monthly_fee_card: String(data.gym.monthly_fee_card ?? 180000),
            monthly_fee_transfer: String(data.gym.monthly_fee_transfer ?? 160000),
            kakao_channel_id: data.gym.kakao_channel_id ?? '',
          })
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  function set(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('도장명을 입력해주세요.')

    setSaving(true)
    try {
      const res = await fetch('/api/gym', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          monthly_fee_card: Number(form.monthly_fee_card) || 180000,
          monthly_fee_transfer: Number(form.monthly_fee_transfer) || 160000,
          kakao_channel_id: form.kakao_channel_id.trim() || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? '저장에 실패했습니다.'); return }
      setGym(data.gym)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  function copyTrialLink() {
    if (!gym?.slug) return
    const link = `${window.location.origin}/${gym.slug}`
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (loading) {
    return (
      <div className="px-4 pt-6 pb-4 space-y-4 animate-pulse">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 bg-gray-200 rounded-xl" />
          <div className="h-7 w-24 bg-gray-200 rounded" />
        </div>
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-100 rounded-2xl" />)}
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
        <h1 className="text-xl font-bold text-gray-900">도장 설정</h1>
      </header>

      <form onSubmit={handleSave} className="space-y-4">
        {/* 기본 정보 */}
        <section className="bg-white rounded-2xl p-4 border border-gray-100 space-y-4">
          <h2 className="text-sm font-bold text-gray-700">기본 정보</h2>

          <Field label="도장명 *">
            <input type="text" value={form.name} onChange={set('name')} placeholder="홍길동 주짓수" className={inputClass} />
          </Field>
          <Field label="연락처">
            <input type="tel" value={form.phone} onChange={set('phone')} placeholder="02-1234-5678" className={inputClass} />
          </Field>
          <Field label="주소">
            <input type="text" value={form.address} onChange={set('address')} placeholder="서울시 강남구..." className={inputClass} />
          </Field>
        </section>

        {/* 수강료 */}
        <section className="bg-white rounded-2xl p-4 border border-gray-100 space-y-4">
          <h2 className="text-sm font-bold text-gray-700">월 수강료</h2>

          <Field label="카드 정기결제">
            <div className="relative">
              <input
                type="number"
                value={form.monthly_fee_card}
                onChange={set('monthly_fee_card')}
                min={0}
                className={inputClass + ' pr-10'}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">원</span>
            </div>
          </Field>
          <Field label="계좌이체">
            <div className="relative">
              <input
                type="number"
                value={form.monthly_fee_transfer}
                onChange={set('monthly_fee_transfer')}
                min={0}
                className={inputClass + ' pr-10'}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">원</span>
            </div>
          </Field>
        </section>

        {/* 카카오 알림 */}
        <section className="bg-white rounded-2xl p-4 border border-gray-100 space-y-4">
          <h2 className="text-sm font-bold text-gray-700">카카오 알림톡</h2>
          <Field label="채널 ID">
            <input
              type="text"
              value={form.kakao_channel_id}
              onChange={set('kakao_channel_id')}
              placeholder="_xKABCd"
              className={inputClass}
            />
          </Field>
          <p className="text-xs text-gray-400 -mt-2">
            카카오 비즈니스 채널의 채널 ID를 입력해주세요.
          </p>
        </section>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 bg-gray-900 text-white font-semibold rounded-xl min-h-[52px] active:bg-gray-700 disabled:opacity-50 flex items-center justify-center gap-2 text-base"
        >
          {saving ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              저장 중...
            </>
          ) : saved ? '✓ 저장됨' : '저장'}
        </button>
      </form>

      {/* 체험 신청 링크 */}
      {gym?.slug && (
        <div className="mt-4 bg-white rounded-2xl p-4 border border-gray-100">
          <h2 className="text-sm font-bold text-gray-700 mb-3">체험 신청 링크</h2>
          <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2.5">
            <p className="flex-1 text-xs text-gray-600 truncate">
              {typeof window !== 'undefined' ? window.location.origin : ''}/{gym.slug}
            </p>
            <button
              type="button"
              onClick={copyTrialLink}
              className="shrink-0 text-xs font-semibold text-gray-900 bg-gray-200 px-3 py-1.5 rounded-lg active:bg-gray-300 min-h-[36px]"
            >
              {copied ? '복사됨!' : '복사'}
            </button>
          </div>
          <Link
            href="/admin/settings/trial"
            className="mt-3 flex items-center justify-between px-1 py-2 active:bg-gray-50 rounded-xl"
          >
            <span className="text-sm text-gray-700 font-medium">체험 신청 관리</span>
            <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      )}
    </div>
  )
}

const inputClass = 'w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 min-h-[44px]'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1.5">{label}</label>
      {children}
    </div>
  )
}
