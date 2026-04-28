import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import BeltPromoteButton from '@/components/admin/BeltPromoteButton'

export const dynamic = 'force-dynamic'

const BELT_KO: Record<string, string> = {
  white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
}
const BELT_COLOR: Record<string, string> = {
  white: 'bg-gray-100 text-gray-700',
  blue: 'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
  brown: 'bg-amber-100 text-amber-800',
  black: 'bg-gray-800 text-white',
}
const PAYMENT_STATUS: Record<string, string> = {
  paid: '결제완료', pending: '대기중', failed: '실패', refunded: '환불',
}
const PAYMENT_STATUS_COLOR: Record<string, string> = {
  paid: 'text-green-600', pending: 'text-orange-500', failed: 'text-red-500', refunded: 'text-gray-400',
}

type Params = Promise<{ id: string }>

export default async function MemberDetailPage({ params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') redirect('/login')

  const { data: member, error } = await supabase
    .from('members')
    .select(`
      id, name, phone, belt, belt_degree, payment_type, status, joined_at, memo,
      belt_history(id, belt, degree, promoted_at, note),
      payments(id, amount, payment_type, status, paid_at, expires_at)
    `)
    .eq('id', id)
    .eq('gym_id', userData.gym_id)
    .single()

  if (error || !member) notFound()

  const beltHistory = [...(member.belt_history ?? [])]
    .sort((a, b) => b.promoted_at.localeCompare(a.promoted_at))
  const payments = [...(member.payments ?? [])]
    .sort((a, b) => b.expires_at.localeCompare(a.expires_at))

  // 최신 유효 만료일
  const latestPaid = [...(member.payments ?? [])]
    .filter(p => p.status === 'paid')
    .sort((a, b) => b.expires_at.localeCompare(a.expires_at))[0]
  const dday = latestPaid
    ? Math.ceil((new Date(latestPaid.expires_at).getTime() - new Date().setHours(0,0,0,0)) / 86400000)
    : null

  return (
    <div className="pb-8">
      {/* 헤더 */}
      <div className="px-4 pt-6 flex items-center gap-3 mb-6">
        <Link
          href="/admin/members"
          className="p-2 rounded-xl text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-xl font-bold text-gray-900 flex-1">{member.name}</h1>
        <Link
          href={`/admin/members/${id}/edit`}
          className="px-3 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-xl active:bg-gray-50 min-h-[44px] flex items-center"
        >
          수정
        </Link>
      </div>

      {/* 프로필 카드 */}
      <div className="mx-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className={`text-sm font-semibold px-3 py-1 rounded-full ${BELT_COLOR[member.belt]}`}>
              {BELT_KO[member.belt]} {member.belt_degree > 0 ? `${member.belt_degree}단` : ''}
            </span>
          </div>
          {dday !== null && (
            <span className={`text-sm font-bold ${dday < 0 ? 'text-red-500' : dday <= 7 ? 'text-orange-500' : 'text-gray-700'}`}>
              {dday === 0 ? 'D-day' : dday < 0 ? `D+${Math.abs(dday)}` : `D-${dday}`}
            </span>
          )}
        </div>

        <div className="space-y-2 text-sm">
          <Row label="전화번호" value={member.phone} />
          <Row label="결제 방식" value={member.payment_type === 'card' ? '카드' : '계좌이체'} />
          <Row label="수강 시작" value={member.joined_at} />
          {latestPaid && <Row label="만료일" value={latestPaid.expires_at} />}
          {member.memo && <Row label="메모" value={member.memo} />}
        </div>
      </div>

      {/* 벨트 승급 버튼 */}
      <div className="px-4 mb-4">
        <BeltPromoteButton memberId={id} currentBelt={member.belt} currentDegree={member.belt_degree} />
      </div>

      {/* 벨트 히스토리 */}
      <Section title="벨트 히스토리" px>
        {beltHistory.length === 0 ? (
          <p className="text-sm text-gray-400">승급 이력이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {beltHistory.map((h) => (
              <li key={h.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${BELT_COLOR[h.belt]}`}>
                    {BELT_KO[h.belt]} {h.degree > 0 ? `${h.degree}단` : ''}
                  </span>
                  {h.note && <span className="text-xs text-gray-400">{h.note}</span>}
                </div>
                <span className="text-xs text-gray-400">{h.promoted_at}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* 결제 내역 */}
      <Section title="결제 내역" px>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-400">결제 내역이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {(p.amount / 10000).toFixed(0)}만원
                    <span className="ml-1 text-xs text-gray-400">
                      ({p.payment_type === 'card' ? '카드' : '이체'})
                    </span>
                  </p>
                  <p className="text-xs text-gray-400">만료 {p.expires_at}</p>
                </div>
                <span className={`text-xs font-medium ${PAYMENT_STATUS_COLOR[p.status]}`}>
                  {PAYMENT_STATUS[p.status] ?? p.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-400">{label}</span>
      <span className="text-gray-900 font-medium">{value}</span>
    </div>
  )
}

function Section({ title, children, px }: { title: string; children: React.ReactNode; px?: boolean }) {
  return (
    <div className={`mb-4 ${px ? 'px-4' : ''}`}>
      <h2 className="text-sm font-semibold text-gray-500 mb-3">{title}</h2>
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        {children}
      </div>
    </div>
  )
}
