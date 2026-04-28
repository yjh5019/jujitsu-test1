'use client'

import { useState } from 'react'

declare global {
  interface Window {
    TossPayments: (clientKey: string) => {
      requestPayment: (method: string, params: Record<string, unknown>) => Promise<void>
    }
  }
}

async function loadTossScript(): Promise<void> {
  if (typeof window === 'undefined' || window.TossPayments !== undefined) return
  await new Promise<void>((resolve, reject) => {
    if (document.getElementById('toss-payment-js')) { resolve(); return }
    const s = document.createElement('script')
    s.id = 'toss-payment-js'
    s.src = 'https://js.tosspayments.com/v1/payment'
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Toss 스크립트 로드 실패'))
    document.head.appendChild(s)
  })
}

interface PayNowButtonProps {
  memberName: string
  gymName: string
}

export default function PayNowButton({ memberName, gymName }: PayNowButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handlePay() {
    setLoading(true)
    setError('')
    try {
      const checkoutRes = await fetch('/api/payments/checkout', { method: 'POST' })
      if (!checkoutRes.ok) {
        const data = await checkoutRes.json()
        setError(data.error ?? '결제를 시작할 수 없습니다.')
        return
      }
      const { orderId, amount } = await checkoutRes.json()

      await loadTossScript()

      const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY
      if (!clientKey) {
        setError('결제 서비스를 준비 중입니다.')
        return
      }

      const toss = window.TossPayments(clientKey)
      await toss.requestPayment('카드', {
        amount,
        orderId,
        orderName: `${gymName} 월 회비`,
        customerName: memberName,
        successUrl: `${window.location.origin}/member/payment/success`,
        failUrl: `${window.location.origin}/member/payment/fail`,
      })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : ''
      // Toss error code for user cancel
      if (!msg.includes('PAYMENT_CANCELLED') && !msg.includes('취소')) {
        setError('결제에 실패했습니다. 다시 시도해주세요.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        onClick={handlePay}
        disabled={loading}
        className="w-full py-4 bg-gray-900 text-white font-bold rounded-2xl min-h-[56px] active:bg-gray-700 disabled:opacity-50 flex items-center justify-center gap-2 text-base"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            결제창 여는 중...
          </>
        ) : '지금 결제하기'}
      </button>
      {error && (
        <p className="mt-2 text-sm text-red-500 text-center">{error}</p>
      )}
    </div>
  )
}
