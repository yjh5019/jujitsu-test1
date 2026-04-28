import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import NoticeList, { NoticeListSkeleton, type NoticeItem } from '@/components/admin/NoticeList'

export const dynamic = 'force-dynamic'

async function NoticesContent() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') redirect('/login')

  const { data } = await supabase
    .from('notices')
    .select('id, title, content, is_pinned, created_at, updated_at')
    .eq('gym_id', userData.gym_id)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })

  return <NoticeList initial={(data ?? []) as NoticeItem[]} />
}

export default function NoticesPage() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">공지사항</h1>
        <Link
          href="/admin/notices/new"
          className="flex items-center gap-1 px-3 py-2 bg-gray-900 text-white text-sm font-medium rounded-xl active:bg-gray-700 min-h-[44px]"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          작성
        </Link>
      </header>

      <Suspense fallback={<NoticeListSkeleton />}>
        <NoticesContent />
      </Suspense>
    </div>
  )
}
