import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PaymentCalendar, { PaymentCalendarSkeleton } from '@/components/admin/PaymentCalendar'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'

export default async function CalendarPage() {
  return (
    <div className="px-4 pt-6 pb-4">
      <header className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">결제 캘린더</h1>
        <p className="text-xs text-gray-400 mt-0.5">당일 만료 회원이 표시됩니다</p>
      </header>

      <Suspense fallback={<PaymentCalendarSkeleton />}>
        <CalendarSection />
      </Suspense>
    </div>
  )
}

async function CalendarSection() {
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
    return (
      <p className="text-sm text-gray-400 text-center py-10">
        도장 정보를 찾을 수 없습니다.
      </p>
    )
  }

  // 오늘 발송된 알림 현황 (크론이 실행됐는지 간접 확인 — 당일 만료 건 수 기준)
  const today = new Date().toISOString().split('T')[0]
  const { count: todayExpireCount } = await supabase
    .from('payments')
    .select('id', { count: 'exact', head: true })
    .eq('gym_id', userData.gym_id)
    .eq('expires_at', today)
    .eq('status', 'paid')

  return (
    <div className="space-y-4">
      {/* 오늘 알림 현황 배너 */}
      {(todayExpireCount ?? 0) > 0 && (
        <div className="flex items-center gap-2 bg-blue-50 rounded-xl px-4 py-3 border border-blue-100">
          <span className="text-sm">🔔</span>
          <p className="text-xs text-blue-700 font-medium">
            오늘 만료 회원 {todayExpireCount}명 · 알림 자동 발송 예정 (오전 9시)
          </p>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <PaymentCalendar gymId={userData.gym_id} />
      </div>
    </div>
  )
}
