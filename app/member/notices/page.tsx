import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ko-KR', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

export default async function MemberNoticesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users').select('gym_id').eq('id', user.id).single()
  if (!userData) redirect('/login')

  const { data: notices } = await supabase
    .from('notices')
    .select('id, title, content, is_pinned, created_at')
    .eq('gym_id', userData.gym_id)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <h1 className="text-xl font-bold text-gray-900">공지사항</h1>

      {!notices || notices.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-3xl mb-3">📢</p>
          <p className="text-sm text-gray-400">등록된 공지사항이 없습니다.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notices.map(n => (
            <NoticeCard key={n.id} notice={n} />
          ))}
        </div>
      )}
    </div>
  )
}

function NoticeCard(props: {
  notice: {
    id: string
    title: string
    content: string
    is_pinned: boolean
    created_at: string
  }
}) {
  const { notice: n } = props
  return (
    <details className="group bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <summary className="flex items-center gap-2 px-4 py-3.5 cursor-pointer select-none list-none min-h-[56px]">
        {n.is_pinned && (
          <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 bg-gray-900 text-white rounded-full">
            고정
          </span>
        )}
        <p className="flex-1 text-sm font-semibold text-gray-900 truncate">{n.title}</p>
        <span className="shrink-0 text-[10px] text-gray-400">{formatDate(n.created_at)}</span>
        <svg
          className="w-4 h-4 text-gray-400 shrink-0 transition-transform group-open:rotate-180"
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </summary>
      <div className="px-4 pb-4 pt-1">
        <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{n.content}</p>
      </div>
    </details>
  )
}
