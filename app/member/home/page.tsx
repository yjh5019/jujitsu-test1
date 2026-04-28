import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import DdayCard from '@/components/member/DdayCard'
import BeltHistory from '@/components/member/BeltHistory'
import WeekSchedule from '@/components/member/WeekSchedule'

export const dynamic = 'force-dynamic'

const BELT_KO: Record<string, string> = {
  white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
}
const BELT_BG: Record<string, string> = {
  white: 'bg-gray-100 text-gray-700',
  blue: 'bg-blue-500 text-white',
  purple: 'bg-purple-600 text-white',
  brown: 'bg-amber-800 text-white',
  black: 'bg-gray-900 text-white',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

export default async function MemberHomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users').select('gym_id').eq('id', user.id).single()
  if (!userData) redirect('/login')

  // Member (linked via user_id)
  const { data: member } = await supabase
    .from('members')
    .select(`
      id, name, belt, belt_degree, status,
      belt_history(belt, degree, promoted_at),
      payments(id, status, expires_at)
    `)
    .eq('user_id', user.id)
    .single()

  // Gym info
  const { data: gym } = await supabase
    .from('gyms').select('name').eq('id', userData.gym_id).single()

  // Schedules
  const { data: schedules } = await supabase
    .from('schedules')
    .select('id, title, day_of_week, start_time, duration_min')
    .eq('gym_id', userData.gym_id)
    .order('start_time', { ascending: true })

  // Latest 2 notices
  const { data: notices } = await supabase
    .from('notices')
    .select('id, title, is_pinned, created_at')
    .eq('gym_id', userData.gym_id)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(2)

  // Billing key
  const { data: billingKey } = member
    ? await supabase
        .from('billing_keys')
        .select('id, is_active')
        .eq('member_id', member.id)
        .eq('is_active', true)
        .maybeSingle()
    : { data: null }

  // D-day calculation (KST)
  const kstToday = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split('T')[0]
  const latestPaid = member?.payments
    ?.filter((p: { status: string }) => p.status === 'paid')
    .sort((a: { expires_at: string }, b: { expires_at: string }) => b.expires_at.localeCompare(a.expires_at))[0] ?? null

  const dday = latestPaid
    ? Math.ceil(
        (new Date(latestPaid.expires_at).getTime() - new Date(kstToday).getTime()) /
        (1000 * 60 * 60 * 24)
      )
    : null

  // Today's schema day (1=월 ... 7=일)
  const jsDay = new Date(Date.now() + 9 * 60 * 60 * 1000).getUTCDay()
  const todaySchemaDay = jsDay === 0 ? 7 : jsDay

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between">
        <h1 className="text-base font-semibold text-gray-500">{gym?.name ?? '도장'}</h1>
        <Link
          href="/member/notices"
          className="p-2 rounded-xl text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
          </svg>
        </Link>
      </header>

      {member ? (
        <>
          {/* Profile */}
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-gray-200 flex items-center justify-center text-xl font-bold text-gray-500">
              {member.name.slice(0, 1)}
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{member.name}</p>
              <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${BELT_BG[member.belt] ?? 'bg-gray-100 text-gray-700'}`}>
                {BELT_KO[member.belt] ?? member.belt} 벨트
              </span>
            </div>
          </div>

          {/* D-day card */}
          <DdayCard
            dday={dday}
            expiresAt={latestPaid?.expires_at ?? null}
            hasBillingKey={!!billingKey}
            memberName={member.name}
          />

          {/* Belt history */}
          <BeltHistory
            currentBelt={member.belt}
            history={member.belt_history ?? []}
          />

          {/* Week schedule */}
          <WeekSchedule
            schedules={schedules ?? []}
            todaySchemaDay={todaySchemaDay}
          />
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-3xl mb-3">🥋</p>
          <p className="text-sm font-semibold text-gray-700 mb-1">계정이 아직 연결되지 않았습니다</p>
          <p className="text-xs text-gray-400">관장님에게 문의해 주세요.</p>
        </div>
      )}

      {/* Notices preview */}
      {notices && notices.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700">공지사항</h3>
            <Link href="/member/notices" className="text-xs text-gray-400 active:underline">
              전체보기
            </Link>
          </div>
          <div className="space-y-2">
            {notices.map(n => (
              <div key={n.id} className="flex items-center gap-2">
                {n.is_pinned && (
                  <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 bg-gray-900 text-white rounded-full">
                    고정
                  </span>
                )}
                <p className="text-sm text-gray-700 truncate flex-1">{n.title}</p>
                <p className="shrink-0 text-[10px] text-gray-400">{formatDate(n.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
