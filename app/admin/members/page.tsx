import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MemberList, MemberListSkeleton, type MemberListItem } from '@/components/admin/MemberList'
import MembersFilterBar from '@/components/admin/MembersFilterBar'

export const dynamic = 'force-dynamic'

const STATUS_TABS = [
  { label: '전체', value: '' },
  { label: '정상', value: 'active' },
  { label: '만료', value: 'expired' },
  { label: '정지', value: 'paused' },
] as const

type SearchParams = Promise<{ status?: string; q?: string }>

export default async function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  const { status, q } = await searchParams

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">회원 관리</h1>
        <Link
          href="/admin/members/new"
          className="flex items-center gap-1 px-3 py-2 bg-gray-900 text-white text-sm font-medium rounded-xl active:bg-gray-700 min-h-[44px]"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          등록
        </Link>
      </header>

      {/* 검색 + 필터 (클라이언트 컴포넌트) */}
      <MembersFilterBar tabs={STATUS_TABS} currentStatus={status ?? ''} currentQ={q ?? ''} />

      {/* 회원 목록 */}
      <Suspense key={`${status}-${q}`} fallback={<MemberListSkeleton />}>
        <MembersListSection status={status} q={q} />
      </Suspense>
    </div>
  )
}

async function MembersListSection({ status, q }: { status?: string; q?: string }) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users')
    .select('gym_id')
    .eq('id', user.id)
    .single()

  if (!userData?.gym_id) return <p className="text-sm text-gray-400 text-center py-8">도장 정보를 찾을 수 없습니다.</p>

  let query = supabase
    .from('members')
    .select('id, name, phone, belt, belt_degree, payment_type, status, joined_at, payments(expires_at, status)')
    .eq('gym_id', userData.gym_id)
    .order('created_at', { ascending: false })

  if (status) query = query.eq('status', status)
  if (q?.trim()) query = query.or(`name.ilike.%${q.trim()}%,phone.ilike.%${q.trim()}%`)

  const { data: members, error } = await query
  if (error) throw new Error(error.message)

  return <MemberList members={(members ?? []) as MemberListItem[]} />
}
