const DAY_LABELS: Record<number, string> = {
  1: '월', 2: '화', 3: '수', 4: '목', 5: '금', 6: '토', 7: '일',
}

interface ScheduleItem {
  id: string
  title: string
  day_of_week: number[]
  start_time: string
  duration_min: number
}

interface WeekScheduleProps {
  schedules: ScheduleItem[]
  todaySchemaDay: number  // 1=월 ... 7=일
}

function formatTime(t: string) {
  return t.slice(0, 5)
}

export default function WeekSchedule({ schedules, todaySchemaDay }: WeekScheduleProps) {
  const days = [1, 2, 3, 4, 5, 6, 7]

  const weekItems = days.map(day => ({
    day,
    label: DAY_LABELS[day],
    isToday: day === todaySchemaDay,
    classes: schedules
      .filter(s => s.day_of_week.includes(day))
      .sort((a, b) => a.start_time.localeCompare(b.start_time)),
  }))

  const hasAnyClass = weekItems.some(d => d.classes.length > 0)

  if (!hasAnyClass) {
    return (
      <div className="bg-white rounded-2xl p-4 border border-gray-100">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">이번 주 수업</h3>
        <p className="text-sm text-gray-400 text-center py-4">등록된 수업이 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">이번 주 수업</h3>

      <div className="space-y-1">
        {weekItems.map(({ day, label, isToday, classes }) => (
          <div
            key={day}
            className={`flex items-start gap-3 px-3 py-2.5 rounded-xl ${
              isToday ? 'bg-gray-900 text-white' : 'text-gray-700'
            }`}
          >
            <div className={`w-5 shrink-0 text-xs font-bold mt-0.5 ${isToday ? 'text-white' : 'text-gray-400'}`}>
              {label}
            </div>

            {classes.length === 0 ? (
              <p className={`text-xs ${isToday ? 'text-gray-400' : 'text-gray-300'}`}>없음</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {classes.map(cls => (
                  <div key={cls.id} className="flex items-center gap-1.5">
                    <span className={`text-xs font-semibold ${isToday ? 'text-white' : 'text-gray-900'}`}>
                      {cls.title}
                    </span>
                    <span className={`text-xs ${isToday ? 'text-gray-300' : 'text-gray-400'}`}>
                      {formatTime(cls.start_time)} ({cls.duration_min}분)
                    </span>
                  </div>
                ))}
              </div>
            )}

            {isToday && (
              <span className="ml-auto shrink-0 text-[10px] font-semibold bg-white/20 text-white px-2 py-0.5 rounded-full">
                오늘
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
