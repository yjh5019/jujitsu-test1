'use client'

import { useState } from 'react'

interface AutoPayToggleProps {
  initialActive: boolean
  billingKeyId: string
  cardCompany: string | null
  cardNumber: string | null
}

export default function AutoPayToggle({
  initialActive,
  billingKeyId,
  cardCompany,
  cardNumber,
}: AutoPayToggleProps) {
  const [isActive, setIsActive] = useState(initialActive)
  const [loading, setLoading] = useState(false)

  async function handleToggle() {
    setLoading(true)
    try {
      const res = await fetch('/api/member/billing-key', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: billingKeyId, is_active: !isActive }),
      })
      if (res.ok) setIsActive(prev => !prev)
    } finally {
      setLoading(false)
    }
  }

  const last4 = cardNumber?.slice(-4) ?? '****'

  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-900">자동결제</h3>
        <button
          onClick={handleToggle}
          disabled={loading}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${
            isActive ? 'bg-gray-900' : 'bg-gray-200'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              isActive ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-7 bg-gray-100 rounded-md flex items-center justify-center">
            <svg className="w-4 h-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-900">
              {cardCompany ?? '등록 카드'} **** {last4}
            </p>
            <p className="text-[10px] text-gray-400">
              {isActive ? '자동갱신 켜짐' : '자동갱신 꺼짐'}
            </p>
          </div>
        </div>

        <a
          href="/member/payment/card"
          className="text-xs font-medium text-gray-500 underline underline-offset-2"
        >
          변경
        </a>
      </div>
    </div>
  )
}
