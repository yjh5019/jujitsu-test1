import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AutoPayToggle from '@/components/member/AutoPayToggle'
import PayNowButton from '@/components/member/PayNowButton'

export const dynamic = 'force-dynamic'

const STATUS_LABEL: Record<string, string> = {
  paid: '완료', pending: '대기', failed: '실패', refunded: '환불',
}
const STATUS_COLOR: Record<string, string> = {
  paid: 'text-green-600 bg-green-50',
  pending: 'text-orange-500 bg-orange-50',
  failed: 'text-red-500 bg-red-50',
  refunded: 'text-gray-400 bg-gray-100',
}
const TYPE_LABEL: Record<string, string> = { card: '카드', transfer: '계좌이체' }

function formatAmount(n: number) {
  return `${(n / 10000).toFixed(0)}만원`
}

function ddayLabel(dday: number): string {
  if (dday > 0) return `D-${dday}`
  if (dday === 0) return 'D-day'
  return `D+${Math.abs(dday)}`
}

function ddayBg(dday: number): string {
  if (dday > 7) return 'bg-gray-900'
  if (dday > 3) return 'bg-amber-500'
  if (dday >= 0) return 'bg-red-500'
  return 'bg-gray-200'
}

function ddayTextColor(dday: number): string {
  return dday < 0 ? 'text-gray-500' : 'text-white'
}

export default async function MemberPaymentPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: member } = await supabase
    .from('members')
    .select(`
      id, name, payment_type, gym_id,
      payments(id, amount, payment_type, status, paid_at, expires_at, toss_order_id, created_at)
    `)
    .eq('user_id', user.id)
    .single()

  if (!member) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <p className="text-3xl mb-3">💳</p>
        <p className="text-sm font-semibold text-gray-700 mb-1">계정이 연결되지 않았습니다</p>
        <p className="text-xs text-gray-400">관장님에게 문의해 주세요.</p>
      </div>
    )
  }

  const { data: gym } = await supabase
    .from('gyms').select('name').eq('id', member.gym_id).single()

  const { data: billingKey } = await supabase
    .from('billing_keys')
    .select('id, card_company, card_number, is_active')
    .eq('member_id', member.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const payments = [...(member.payments ?? [])]
    .sort((a: { created_at: string }, b: { created_at: string }) =>
      b.created_at.localeCompare(a.created_at)
    )

  // D-day (KST)
  const kstToday = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split('T')[0]
  const latestPaid = payments
    .filter((p: { status: string }) => p.status === 'paid')
    .sort((a: { expires_at: string }, b: { expires_at: string }) => b.expires_at.localeCompare(a.expires_at))[0] ?? null

  const dday = latestPaid
    ? Math.ceil(
        (new Date(latestPaid.expires_at).getTime() - new Date(kstToday).getTime()) /
        (1000 * 60 * 60 * 24)
      )
    : null

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <h1 className="text-xl font-bold text-gray-900">결제 현황</h1>

      {/* D-day 크게 표시 */}
      <div className={`rounded-3xl px-6 py-6 ${dday !== null ? ddayBg(dday) : 'bg-gray-100'}`}>
        <p className={`text-sm font-medium mb-1 ${dday !== null ? ddayTextColor(dday) : 'text-gray-400'} opacity-70`}>
          회원권 만료까지
        </p>
        <p className={`text-7xl font-black tracking-tight leading-none mb-3 ${dday !== null ? ddayTextColor(dday) : 'text-gray-400'}`}>
          {dday === null ? '-' : ddayLabel(dday)}
        </p>
        <p className={`text-sm ${dday !== null ? ddayTextColor(dday) : 'text-gray-400'} opacity-70`}>
          {latestPaid ? `${latestPaid.expires_at} 만료` : '결제 내역 없음'}
        </p>
      </div>

      {/* 자동결제 / 카드 정보 */}
      {billingKey ? (
        <AutoPayToggle
          initialActive={billingKey.is_active}
          billingKeyId={billingKey.id}
          cardCompany={billingKey.card_company}
          cardNumber={billingKey.card_number}
        />
      ) : (
        <div className="bg-white rounded-2xl p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-0.5">자동결제</p>
              <p className="text-xs text-gray-400">등록된 카드가 없습니다</p>
            </div>
            <a
              href="/member/payment/card"
              className="px-4 py-2 bg-gray-900 text-white text-xs font-semibold rounded-xl active:bg-gray-700 min-h-[44px] flex items-center"
            >
              카드 등록
            </a>
          </div>
        </div>
      )}

      {/* 지금 결제하기 */}
      <PayNowButton memberName={member.name} gymName={gym?.name ?? '도장'} />

      {/* 결제 내역 */}
      <div>
        <h2 className="text-sm font-semibold text-gray-700 mb-2">결제 내역</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">결제 내역이 없습니다.</p>
        ) : (
          <div className="space-y-2">
            {payments.map((p: {
              id: string
              amount: number
              payment_type: string
              status: string
              paid_at: string | null
              expires_at: string
              created_at: string
            }) => (
              <div key={p.id} className="bg-white rounded-2xl px-4 py-3 border border-gray-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{formatAmount(p.amount)}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {p.paid_at
                      ? new Date(p.paid_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' })
                      : new Date(p.created_at).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
                    }
                    {' · '}{TYPE_LABEL[p.payment_type] ?? p.payment_type}
                    {' · '}{p.expires_at} 만료
                  </p>
                </div>
                <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLOR[p.status] ?? 'text-gray-400 bg-gray-100'}`}>
                  {STATUS_LABEL[p.status] ?? p.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
