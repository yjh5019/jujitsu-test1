import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{
  paymentKey?: string
  orderId?: string
  amount?: string
}>

export default async function PaymentSuccessPage({ searchParams }: { searchParams: SearchParams }) {
  const { paymentKey, orderId, amount } = await searchParams

  if (!paymentKey || !orderId || !amount) {
    redirect('/member/payment')
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: member } = await supabase
    .from('members').select('id').eq('user_id', user.id).single()
  if (!member) redirect('/member/payment')

  // Find pending payment
  const { data: payment } = await supabase
    .from('payments')
    .select('id, amount, expires_at')
    .eq('toss_order_id', orderId)
    .eq('member_id', member.id)
    .eq('status', 'pending')
    .maybeSingle()

  // If already confirmed or not found, show success (idempotent)
  if (!payment) {
    return <SuccessUI expiresAt={null} amount={Number(amount)} />
  }

  // Amount verification
  if (payment.amount !== Number(amount)) {
    return (
      <ErrorUI message="결제 금액이 일치하지 않습니다." />
    )
  }

  // Confirm with Toss API
  try {
    const tossRes = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from((process.env.TOSS_SECRET_KEY ?? '') + ':').toString('base64'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ paymentKey, orderId, amount: Number(amount) }),
    })

    if (!tossRes.ok) {
      const err = await tossRes.json().catch(() => ({}))
      return <ErrorUI message={err.message ?? '결제 확인에 실패했습니다.'} />
    }

    await supabase
      .from('payments')
      .update({
        status: 'paid',
        toss_payment_key: paymentKey,
        paid_at: new Date().toISOString(),
      })
      .eq('id', payment.id)

    return <SuccessUI expiresAt={payment.expires_at} amount={payment.amount} />
  } catch {
    return <ErrorUI message="네트워크 오류가 발생했습니다." />
  }
}

function SuccessUI({ expiresAt, amount }: { expiresAt: string | null; amount: number }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
        <svg className="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="text-2xl font-black text-gray-900 mb-2">결제 완료!</h1>
      <p className="text-sm text-gray-500 mb-1">
        {(amount / 10000).toFixed(0)}만원이 결제되었습니다.
      </p>
      {expiresAt && (
        <p className="text-sm text-gray-500 mb-8">
          회원권 만료일: <span className="font-semibold text-gray-900">{expiresAt}</span>
        </p>
      )}
      <Link
        href="/member/payment"
        className="w-full max-w-xs py-3.5 bg-gray-900 text-white font-semibold rounded-xl min-h-[52px] flex items-center justify-center active:bg-gray-700"
      >
        확인
      </Link>
    </div>
  )
}

function ErrorUI({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6">
        <svg className="w-10 h-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
      <h1 className="text-xl font-black text-gray-900 mb-2">결제 오류</h1>
      <p className="text-sm text-gray-500 mb-8">{message}</p>
      <Link
        href="/member/payment"
        className="w-full max-w-xs py-3.5 bg-gray-900 text-white font-semibold rounded-xl min-h-[52px] flex items-center justify-center active:bg-gray-700"
      >
        돌아가기
      </Link>
    </div>
  )
}
