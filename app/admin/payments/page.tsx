import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PaymentsMonthFilter from '@/components/admin/PaymentsMonthFilter'

export const dynamic = 'force-dynamic'

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  paid: '완료', pending: '대기', failed: '실패', refunded: '환불',
}
const PAYMENT_STATUS_COLOR: Record<string, string> = {
  paid: 'text-green-600 bg-green-50',
  pending: 'text-orange-500 bg-orange-50',
  failed: 'text-red-500 bg-red-50',
  refunded: 'text-gray-400 bg-gray-100',
}

type SearchParams = Promise<{ month?: string }>

export default async function PaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  const { month } = await searchParams

  // 기본값: 이번 달 (YYYY-MM)
  const now = new Date()
  const currentMonth = month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">결제 관리</h1>
        <Link
          href="/admin/payments/new"
          className="flex items-center gap-1 px-3 py-2 bg-gray-900 text-white text-sm font-medium rounded-xl active:bg-gray-700 min-h-[44px]"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          등록
        </Link>
      </header>

      {/* 월 필터 */}
      <PaymentsMonthFilter currentMonth={currentMonth} />

      <Suspense key={currentMonth} fallback={<PaymentPageSkeleton />}>
        <PaymentsContent month={currentMonth} />
      </Suspense>
    </div>
  )
}

async function PaymentsContent({ month }: { month: string }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users').select('gym_id').eq('id', user.id).single()
  if (!userData?.gym_id) return <p className="text-sm text-gray-400 text-center py-8">도장 정보를 찾을 수 없습니다.</p>

  const gymId = userData.gym_id
  const [y, m] = month.split('-')
  const monthStart = `${y}-${m}-01`
  const lastDay = new Date(Number(y), Number(m), 0).getDate()
  const monthEnd = `${y}-${m}-${String(lastDay).padStart(2, '0')}`
  const today = new Date().toISOString().split('T')[0]

  const [paymentsRes, unpaidRes] = await Promise.all([
    // 해당 월 결제 내역 (created_at 기준)
    supabase
      .from('payments')
      .select('id, amount, payment_type, status, paid_at, expires_at, members(id, name, belt)')
      .eq('gym_id', gymId)
      .gte('created_at', monthStart + 'T00:00:00Z')
      .lte('created_at', monthEnd + 'T23:59:59Z')
      .order('created_at', { ascending: false }),

    // 미납 회원: 만료일이 지났고 paid 결제가 없는 활성 회원
    supabase
      .from('members')
      .select('id, name, belt, payments(expires_at, status)')
      .eq('gym_id', gymId)
      .eq('status', 'active'),
  ])

  const payments = paymentsRes.data ?? []

  // 이번 달 수입 집계
  const paidPayments = payments.filter(p => p.status === 'paid')
  const cardRevenue = paidPayments
    .filter(p => p.payment_type === 'card')
    .reduce((s, p) => s + p.amount, 0)
  const transferRevenue = paidPayments
    .filter(p => p.payment_type === 'transfer')
    .reduce((s, p) => s + p.amount, 0)
  const totalRevenue = cardRevenue + transferRevenue

  // 미납 회원 필터링: 최신 paid 만료일이 오늘 이전인 회원
  const unpaidMembers = (unpaidRes.data ?? []).filter(member => {
    const latestPaid = (member.payments ?? [])
      .filter((p: { status: string; expires_at: string }) => p.status === 'paid')
      .sort((a: { expires_at: string }, b: { expires_at: string }) => b.expires_at.localeCompare(a.expires_at))[0]
    return !latestPaid || latestPaid.expires_at < today
  })

  const BELT_COLOR: Record<string, string> = {
    white: 'bg-gray-100 text-gray-600', blue: 'bg-blue-100 text-blue-700',
    purple: 'bg-purple-100 text-purple-700', brown: 'bg-amber-100 text-amber-800',
    black: 'bg-gray-800 text-white',
  }
  const BELT_KO: Record<string, string> = {
    white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
  }

  return (
    <div className="space-y-5">
      {/* 이번 달 수입 요약 */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <p className="text-xs text-gray-400 font-medium mb-3">{month} 수입</p>
        <p className="text-2xl font-bold text-gray-900 mb-3">
          {(totalRevenue / 10000).toFixed(0)}만원
        </p>
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
            <span className="text-gray-500">카드</span>
            <span className="font-semibold text-gray-900">{(cardRevenue / 10000).toFixed(0)}만</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-gray-500">계좌이체</span>
            <span className="font-semibold text-gray-900">{(transferRevenue / 10000).toFixed(0)}만</span>
          </div>
          <div className="ml-auto text-gray-400 text-xs self-end">{paidPayments.length}건</div>
        </div>
      </div>

      {/* 미납 회원 */}
      {unpaidMembers.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 mb-2">
            미납 회원
            <span className="ml-1.5 px-1.5 py-0.5 bg-red-100 text-red-600 text-xs rounded-full">{unpaidMembers.length}</span>
          </h2>
          <ul className="space-y-2">
            {unpaidMembers.map(member => (
              <li key={member.id}>
                <Link
                  href={`/admin/members/${member.id}`}
                  className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-red-100 active:bg-red-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${BELT_COLOR[member.belt] ?? 'bg-gray-100 text-gray-600'}`}>
                      {BELT_KO[member.belt] ?? member.belt}
                    </span>
                    <span className="text-sm font-medium text-gray-900">{member.name}</span>
                  </div>
                  <span className="text-xs text-red-500 font-medium">미납</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 결제 내역 */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 mb-2">결제 내역 ({payments.length}건)</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">결제 내역이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {payments.map(p => {
              const member = Array.isArray(p.members) ? p.members[0] : p.members
              return (
                <li key={p.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        {member && (
                          <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${BELT_COLOR[member.belt] ?? 'bg-gray-100 text-gray-600'}`}>
                            {BELT_KO[member.belt] ?? member.belt}
                          </span>
                        )}
                        <span className="text-sm font-semibold text-gray-900 truncate">
                          {member?.name ?? '알 수 없음'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        {p.payment_type === 'card' ? '카드' : '계좌이체'}
                        {p.paid_at ? ` · ${p.paid_at.slice(0, 10)}` : ''}
                        {' · 만료 '}{p.expires_at}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-gray-900">{(p.amount / 10000).toFixed(0)}만원</p>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${PAYMENT_STATUS_COLOR[p.status] ?? 'text-gray-400 bg-gray-100'}`}>
                        {PAYMENT_STATUS_LABEL[p.status] ?? p.status}
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

function PaymentPageSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="h-3 w-20 bg-gray-100 rounded mb-3" />
        <div className="h-8 w-28 bg-gray-200 rounded mb-3" />
        <div className="flex gap-4">
          <div className="h-4 w-24 bg-gray-100 rounded" />
          <div className="h-4 w-24 bg-gray-100 rounded" />
        </div>
      </div>
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-100 px-4 py-3">
          <div className="flex justify-between">
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <div className="h-5 w-12 bg-gray-200 rounded-full" />
                <div className="h-5 w-16 bg-gray-200 rounded" />
              </div>
              <div className="h-3 w-36 bg-gray-100 rounded" />
            </div>
            <div className="text-right space-y-1">
              <div className="h-5 w-14 bg-gray-200 rounded ml-auto" />
              <div className="h-4 w-10 bg-gray-100 rounded ml-auto" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
