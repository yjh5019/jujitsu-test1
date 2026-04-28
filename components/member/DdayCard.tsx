interface DdayCardProps {
  dday: number | null
  expiresAt: string | null
  hasBillingKey: boolean
  memberName: string
}

function ddayLabel(dday: number): string {
  if (dday > 0) return `D-${dday}`
  if (dday === 0) return 'D-day'
  return `D+${Math.abs(dday)}`
}

function cardStyle(dday: number | null): { bg: string; text: string; sub: string } {
  if (dday === null) return { bg: 'bg-white border border-gray-200', text: 'text-gray-400', sub: 'text-gray-300' }
  if (dday > 7) return { bg: 'bg-gray-900', text: 'text-white', sub: 'text-gray-400' }
  if (dday > 3) return { bg: 'bg-amber-500', text: 'text-white', sub: 'text-amber-200' }
  if (dday >= 0) return { bg: 'bg-red-500', text: 'text-white', sub: 'text-red-200' }
  return { bg: 'bg-gray-100', text: 'text-gray-500', sub: 'text-gray-400' }
}

export default function DdayCard({ dday, expiresAt, hasBillingKey, memberName }: DdayCardProps) {
  const { bg, text, sub } = cardStyle(dday)

  return (
    <div className={`${bg} rounded-3xl px-6 py-5`}>
      <p className={`text-sm font-medium ${sub} mb-1`}>{memberName}님의 회원권</p>

      <p className={`text-6xl font-black tracking-tight ${text} leading-none mb-3`}>
        {dday === null ? '-' : ddayLabel(dday)}
      </p>

      <div className={`flex items-center justify-between ${sub}`}>
        <p className="text-sm">
          {expiresAt ? `${expiresAt} 만료` : '결제 내역 없음'}
        </p>
        {hasBillingKey && (
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            dday !== null && dday > 0 ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'
          }`}>
            자동갱신
          </span>
        )}
      </div>
    </div>
  )
}
