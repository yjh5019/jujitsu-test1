'use client'

import Link from 'next/link'

const BELT_KO: Record<string, string> = {
  white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
}
const BELT_COLOR: Record<string, string> = {
  white: 'bg-gray-100 text-gray-600',
  blue: 'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
  brown: 'bg-amber-100 text-amber-800',
  black: 'bg-gray-800 text-white',
}
const STATUS_LABEL: Record<string, string> = {
  active: '정상', expired: '만료', paused: '정지',
}
const STATUS_COLOR: Record<string, string> = {
  active: 'text-green-600', expired: 'text-red-500', paused: 'text-gray-400',
}

export interface MemberListItem {
  id: string
  name: string
  phone: string
  belt: string
  belt_degree: number
  payment_type: string
  status: string
  joined_at: string
  payments: { expires_at: string; status: string }[]
}

function getLatestExpiry(payments: { expires_at: string; status: string }[]) {
  const paid = payments
    .filter(p => p.status === 'paid')
    .sort((a, b) => b.expires_at.localeCompare(a.expires_at))
  return paid[0]?.expires_at ?? null
}

function getDday(expiresAt: string | null) {
  if (!expiresAt) return null
  const diff = new Date(expiresAt).getTime() - new Date().setHours(0, 0, 0, 0)
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

interface MemberListProps {
  members: MemberListItem[]
}

export function MemberList({ members }: MemberListProps) {
  if (members.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400 text-sm">
        회원이 없습니다.
      </div>
    )
  }

  return (
    <ul className="space-y-2">
      {members.map((m) => {
        const expiry = getLatestExpiry(m.payments)
        const dday = getDday(expiry)

        return (
          <li key={m.id}>
            <Link
              href={`/admin/members/${m.id}`}
              className="flex items-center justify-between bg-white rounded-2xl px-4 py-3.5 border border-gray-100 active:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${BELT_COLOR[m.belt] ?? 'bg-gray-100 text-gray-600'}`}>
                  {BELT_KO[m.belt] ?? m.belt}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{m.name}</p>
                  <p className="text-xs text-gray-400">{m.phone}</p>
                </div>
              </div>

              <div className="shrink-0 text-right ml-3">
                {expiry ? (
                  <>
                    <p className={`text-sm font-bold ${dday !== null && dday < 0 ? 'text-red-500' : dday !== null && dday <= 7 ? 'text-orange-500' : 'text-gray-700'}`}>
                      {dday === null ? '-' : dday === 0 ? 'D-day' : dday < 0 ? `D+${Math.abs(dday)}` : `D-${dday}`}
                    </p>
                    <p className="text-[10px] text-gray-400">{expiry}</p>
                  </>
                ) : (
                  <p className={`text-xs font-medium ${STATUS_COLOR[m.status] ?? 'text-gray-400'}`}>
                    {STATUS_LABEL[m.status] ?? m.status}
                  </p>
                )}
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function MemberListSkeleton() {
  return (
    <ul className="space-y-2 animate-pulse">
      {[...Array(5)].map((_, i) => (
        <li key={i} className="flex items-center justify-between bg-white rounded-2xl px-4 py-3.5 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="h-5 w-12 bg-gray-200 rounded-full" />
            <div>
              <div className="h-4 w-20 bg-gray-200 rounded mb-1" />
              <div className="h-3 w-24 bg-gray-100 rounded" />
            </div>
          </div>
          <div className="text-right">
            <div className="h-4 w-10 bg-gray-200 rounded mb-1 ml-auto" />
            <div className="h-3 w-16 bg-gray-100 rounded ml-auto" />
          </div>
        </li>
      ))}
    </ul>
  )
}
