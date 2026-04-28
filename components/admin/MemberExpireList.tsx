const BELT_KO: Record<string, string> = {
  white: '화이트',
  blue: '블루',
  purple: '퍼플',
  brown: '브라운',
  black: '블랙',
}

const BELT_COLOR: Record<string, string> = {
  white: 'bg-gray-100 text-gray-600',
  blue: 'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
  brown: 'bg-amber-100 text-amber-800',
  black: 'bg-gray-800 text-white',
}

export interface ExpireMember {
  id: string
  name: string
  belt: string
  expires_at: string
  dday: number
}

interface MemberExpireListProps {
  members: ExpireMember[]
}

export function MemberExpireList({ members }: MemberExpireListProps) {
  if (members.length === 0) {
    return (
      <p className="text-sm text-gray-400 text-center py-6">
        7일 이내 만료 예정 회원이 없습니다.
      </p>
    )
  }

  return (
    <ul className="space-y-2">
      {members.map((m) => (
        <li
          key={m.id}
          className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100"
        >
          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${BELT_COLOR[m.belt] ?? 'bg-gray-100 text-gray-600'}`}
            >
              {BELT_KO[m.belt] ?? m.belt}
            </span>
            <span className="text-sm font-medium text-gray-900">{m.name}</span>
          </div>
          <div className="text-right">
            <p
              className={`text-sm font-bold ${m.dday <= 0 ? 'text-red-500' : m.dday <= 3 ? 'text-orange-500' : 'text-gray-600'}`}
            >
              {m.dday === 0 ? 'D-day' : m.dday < 0 ? `D+${Math.abs(m.dday)}` : `D-${m.dday}`}
            </p>
            <p className="text-xs text-gray-400">{m.expires_at}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function MemberExpireListSkeleton() {
  return (
    <ul className="space-y-2 animate-pulse">
      {[...Array(3)].map((_, i) => (
        <li key={i} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="h-5 w-12 bg-gray-200 rounded-full" />
            <div className="h-4 w-16 bg-gray-200 rounded" />
          </div>
          <div className="text-right space-y-1">
            <div className="h-4 w-10 bg-gray-200 rounded ml-auto" />
            <div className="h-3 w-16 bg-gray-100 rounded ml-auto" />
          </div>
        </li>
      ))}
    </ul>
  )
}
