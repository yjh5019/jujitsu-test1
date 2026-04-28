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

export interface DayMember {
  memberId: string
  name: string
  belt: string
  paymentType: 'card' | 'transfer'
  hasBillingKey: boolean
  amount: number
}

interface DayMemberListProps {
  date: string   // 'YYYY-MM-DD'
  members: DayMember[]
}

export function DayMemberList({ date, members }: DayMemberListProps) {
  const [y, m, d] = date.split('-')
  const label = `${Number(m)}월 ${Number(d)}일`

  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold text-gray-500 mb-2">{label} 만료 회원</h3>

      {members.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-5">
          해당 날짜에 만료 회원이 없습니다.
        </p>
      ) : (
        <ul className="space-y-2">
          {members.map((m) => (
            <li
              key={m.memberId}
              className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full ${BELT_COLOR[m.belt] ?? 'bg-gray-100 text-gray-600'}`}
                >
                  {BELT_KO[m.belt] ?? m.belt}
                </span>
                <span className="text-sm font-medium text-gray-900">{m.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {m.hasBillingKey ? (
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                    자동결제
                  </span>
                ) : (
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                    {m.paymentType === 'card' ? '카드' : '계좌이체'}
                  </span>
                )}
                <span className="text-xs text-gray-400">
                  {(m.amount / 10000).toFixed(0)}만
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function DayMemberListSkeleton() {
  return (
    <div className="mt-4 animate-pulse">
      <div className="h-4 w-28 bg-gray-200 rounded mb-2" />
      <ul className="space-y-2">
        {[...Array(2)].map((_, i) => (
          <li key={i} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100">
            <div className="flex items-center gap-2">
              <div className="h-5 w-12 bg-gray-200 rounded-full" />
              <div className="h-4 w-16 bg-gray-200 rounded" />
            </div>
            <div className="h-5 w-14 bg-gray-100 rounded-full" />
          </li>
        ))}
      </ul>
    </div>
  )
}
