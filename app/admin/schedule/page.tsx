import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ScheduleList, { ScheduleListSkeleton, type ScheduleItem } from '@/components/admin/ScheduleList'

export const dynamic = 'force-dynamic'

async function ScheduleContent() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') redirect('/login')

  const { data } = await supabase
    .from('schedules')
    .select('id, title, day_of_week, start_time, duration_min')
    .eq('gym_id', userData.gym_id)
    .order('start_time', { ascending: true })

  return <ScheduleList initial={(data ?? []) as ScheduleItem[]} />
}

export default function SchedulePage() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">수업 스케줄</h1>
      </header>

      <Suspense fallback={<ScheduleListSkeleton />}>
        <ScheduleContent />
      </Suspense>
    </div>
  )
}
