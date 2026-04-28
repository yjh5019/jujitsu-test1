import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { StatCard, StatsGrid, StatsGridSkeleton } from '@/components/admin/DashboardStats'
import { MemberExpireList, MemberExpireListSkeleton, type ExpireMember } from '@/components/admin/MemberExpireList'

export const revalidate = 300

export default async function DashboardPage() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">대시보드</h1>
        <Link
          href="/admin/settings"
          className="p-2 rounded-xl text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </Link>
      </header>

      {/* 통계 카드 */}
      <Suspense fallback={<StatsGridSkeleton />}>
        <DashboardStatsSection />
      </Suspense>

      {/* 빠른 실행 버튼 */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 mb-3">빠른 실행</h2>
        <div className="grid grid-cols-3 gap-2">
          <QuickActionButton href="/admin/members/new" label="회원 등록" icon="👤" />
          <QuickActionButton href="/admin/notices" label="공지 작성" icon="📢" />
          <QuickActionButton href="/admin/payments" label="결제 등록" icon="💳" />
        </div>
      </section>

      {/* 만료 임박 회원 */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 mb-3">만료 임박 (7일 이내)</h2>
        <Suspense fallback={<MemberExpireListSkeleton />}>
          <ExpireMembersSection />
        </Suspense>
      </section>
    </div>
  )
}

async function DashboardStatsSection() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users')
    .select('gym_id')
    .eq('id', user.id)
    .single()

  if (!userData?.gym_id) {
    return <p className="text-sm text-gray-400">도장 정보를 찾을 수 없습니다.</p>
  }

  const gymId = userData.gym_id

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

  const weekEnd = new Date(now)
  weekEnd.setDate(weekEnd.getDate() + 7)
  const weekEndStr = weekEnd.toISOString().split('T')[0]
  const todayStr = now.toISOString().split('T')[0]

  const [membersRes, revenueRes, expireRes] = await Promise.all([
    supabase
      .from('members')
      .select('id', { count: 'exact', head: true })
      .eq('gym_id', gymId)
      .eq('status', 'active'),
    supabase
      .from('payments')
      .select('amount')
      .eq('gym_id', gymId)
      .eq('status', 'paid')
      .gte('paid_at', monthStart)
      .lte('paid_at', monthEnd + 'T23:59:59Z'),
    supabase
      .from('payments')
      .select('id', { count: 'exact', head: true })
      .eq('gym_id', gymId)
      .gte('expires_at', todayStr)
      .lte('expires_at', weekEndStr),
  ])

  const totalMembers = membersRes.count ?? 0
  const monthRevenue = (revenueRes.data ?? []).reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const expireCount = expireRes.count ?? 0

  return (
    <StatsGrid>
      <StatCard label="전체 회원" value={`${totalMembers}명`} />
      <StatCard
        label="이번 달 매출"
        value={`${(monthRevenue / 10000).toFixed(0)}만원`}
        sub="카드 + 계좌이체"
      />
      <StatCard label="이번 주 만료" value={`${expireCount}명`} sub="7일 이내" />
    </StatsGrid>
  )
}

async function ExpireMembersSection() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users')
    .select('gym_id')
    .eq('id', user.id)
    .single()

  if (!userData?.gym_id) return null

  const gymId = userData.gym_id
  const now = new Date()
  const todayStr = now.toISOString().split('T')[0]
  const weekEnd = new Date(now)
  weekEnd.setDate(weekEnd.getDate() + 7)
  const weekEndStr = weekEnd.toISOString().split('T')[0]

  const { data: payments } = await supabase
    .from('payments')
    .select('member_id, expires_at, members(id, name, belt)')
    .eq('gym_id', gymId)
    .eq('status', 'paid')
    .gte('expires_at', todayStr)
    .lte('expires_at', weekEndStr)
    .order('expires_at', { ascending: true })

  const members: ExpireMember[] = (payments ?? []).map((p) => {
    const member = Array.isArray(p.members) ? p.members[0] : p.members
    const expires = new Date(p.expires_at)
    const diffMs = expires.getTime() - now.setHours(0, 0, 0, 0)
    const dday = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
    return {
      id: member?.id ?? p.member_id,
      name: member?.name ?? '이름 없음',
      belt: member?.belt ?? 'white',
      expires_at: p.expires_at,
      dday,
    }
  })

  return <MemberExpireList members={members} />
}

function QuickActionButton({ href, label, icon }: { href: string; label: string; icon: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center justify-center gap-1.5 bg-white rounded-2xl py-4 border border-gray-100 shadow-sm active:bg-gray-50 transition-colors min-h-[80px]"
    >
      <span className="text-xl">{icon}</span>
      <span className="text-xs font-medium text-gray-700">{label}</span>
    </Link>
  )
}
