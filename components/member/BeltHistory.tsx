const BELTS = ['white', 'blue', 'purple', 'brown', 'black'] as const
type Belt = typeof BELTS[number]

const BELT_KO: Record<Belt, string> = {
  white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
}
const BELT_BG: Record<Belt, string> = {
  white: 'bg-white border-2 border-gray-300',
  blue: 'bg-blue-500',
  purple: 'bg-purple-600',
  brown: 'bg-amber-800',
  black: 'bg-gray-900',
}
const BELT_TEXT_COLOR: Record<Belt, string> = {
  white: 'text-gray-600',
  blue: 'text-blue-600',
  purple: 'text-purple-600',
  brown: 'text-amber-800',
  black: 'text-gray-900',
}

interface BeltHistoryItem {
  belt: string
  degree: number
  promoted_at: string
}

interface BeltHistoryProps {
  currentBelt: string
  history: BeltHistoryItem[]
}

function formatPromotedAt(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ko-KR', { year: '2-digit', month: 'short' })
}

export default function BeltHistory({ currentBelt, history }: BeltHistoryProps) {
  const currentIdx = BELTS.indexOf(currentBelt as Belt)

  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">벨트 히스토리</h3>

      <div className="flex items-start justify-between">
        {BELTS.map((belt, idx) => {
          const achieved = idx <= currentIdx
          const isCurrent = idx === currentIdx
          const histItem = history.find(h => h.belt === belt)

          return (
            <div key={belt} className="flex flex-col items-center gap-1.5 flex-1">
              {/* Circle */}
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                  achieved
                    ? BELT_BG[belt]
                    : 'bg-gray-100'
                } ${isCurrent ? 'ring-2 ring-offset-2 ring-gray-900 scale-110' : ''}`}
              >
                {isCurrent && (
                  <div className={`w-3 h-3 rounded-full ${belt === 'white' ? 'bg-gray-400' : 'bg-white'}`} />
                )}
              </div>

              {/* Label */}
              <span className={`text-[10px] font-medium ${
                achieved ? BELT_TEXT_COLOR[belt] : 'text-gray-300'
              } ${isCurrent ? 'font-bold' : ''}`}>
                {BELT_KO[belt]}
              </span>

              {/* Date */}
              <span className="text-[9px] text-gray-400 text-center leading-tight">
                {histItem ? formatPromotedAt(histItem.promoted_at) : ''}
              </span>
            </div>
          )
        })}
      </div>

      {/* Connecting line behind circles */}
      <div className="relative -mt-[52px] mb-3 px-5 pointer-events-none">
        <div className="h-px bg-gray-200 mt-[18px]" />
      </div>
      <div className="mt-10" />
    </div>
  )
}
