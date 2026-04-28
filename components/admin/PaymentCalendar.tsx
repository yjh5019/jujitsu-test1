'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DayMemberList, DayMemberListSkeleton, type DayMember } from './DayMemberList'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function toDateStr(y: number, m: number, d: number) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function today() {
  const d = new Date()
  return toDateStr(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

interface MonthPayments {
  // dateStr → list of members expiring that day
  [dateStr: string]: DayMember[]
}

export default function PaymentCalendar({ gymId }: { gymId: string }) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1) // 1-based
  const [selectedDate, setSelectedDate] = useState<string | null>(today())
  const [monthData, setMonthData] = useState<MonthPayments>({})
  const [loading, setLoading] = useState(true)
  const [dayLoading, setDayLoading] = useState(false)

  const fetchMonth = useCallback(async (y: number, m: number) => {
    setLoading(true)
    const supabase = createClient()

    const monthStart = toDateStr(y, m, 1)
    const lastDay = new Date(y, m, 0).getDate()
    const monthEnd = toDateStr(y, m, lastDay)

    const { data: payments } = await supabase
      .from('payments')
      .select(`
        member_id,
        expires_at,
        amount,
        payment_type,
        members(id, name, belt),
        billing_keys(id, is_active)
      `)
      .eq('gym_id', gymId)
      .eq('status', 'paid')
      .gte('expires_at', monthStart)
      .lte('expires_at', monthEnd)
      .order('expires_at', { ascending: true })

    const grouped: MonthPayments = {}
    for (const p of payments ?? []) {
      const member = Array.isArray(p.members) ? p.members[0] : p.members
      const billingKeys = Array.isArray(p.billing_keys) ? p.billing_keys : (p.billing_keys ? [p.billing_keys] : [])
      const hasBillingKey = billingKeys.some((bk: { is_active: boolean }) => bk.is_active)

      const entry: DayMember = {
        memberId: member?.id ?? p.member_id,
        name: member?.name ?? '이름 없음',
        belt: member?.belt ?? 'white',
        paymentType: p.payment_type as 'card' | 'transfer',
        hasBillingKey,
        amount: p.amount,
      }
      if (!grouped[p.expires_at]) grouped[p.expires_at] = []
      grouped[p.expires_at].push(entry)
    }

    setMonthData(grouped)
    setLoading(false)
  }, [gymId])

  useEffect(() => {
    fetchMonth(year, month)
  }, [year, month, fetchMonth])

  function prevMonth() {
    if (month === 1) { setYear(y => y - 1); setMonth(12) }
    else setMonth(m => m - 1)
    setSelectedDate(null)
  }

  function nextMonth() {
    if (month === 12) { setYear(y => y + 1); setMonth(1) }
    else setMonth(m => m + 1)
    setSelectedDate(null)
  }

  // 달력 날짜 배열 생성
  const firstDow = new Date(year, month - 1, 1).getDay() // 0=일
  const daysInMonth = new Date(year, month, 0).getDate()
  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  // 6주 채우기
  while (cells.length % 7 !== 0) cells.push(null)

  const todayStr = today()
  const selectedMembers = selectedDate ? (monthData[selectedDate] ?? []) : []

  return (
    <div>
      {/* 월 헤더 */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={prevMonth}
          className="p-2 rounded-xl text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="이전 달"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 className="text-base font-bold text-gray-900">
          {year}년 {month}월
        </h2>
        <button
          onClick={nextMonth}
          className="p-2 rounded-xl text-gray-500 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="다음 달"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* 요일 헤더 */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map((w, i) => (
          <div
            key={w}
            className={`text-center text-xs font-medium py-1 ${i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-gray-400'}`}
          >
            {w}
          </div>
        ))}
      </div>

      {/* 날짜 그리드 */}
      {loading ? (
        <CalendarSkeleton />
      ) : (
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} />

            const dateStr = toDateStr(year, month, day)
            const hasExpiry = Boolean(monthData[dateStr]?.length)
            const isToday = dateStr === todayStr
            const isSelected = dateStr === selectedDate
            const dow = idx % 7

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                className={`
                  relative flex flex-col items-center justify-center py-2 rounded-xl min-h-[44px] transition-colors
                  ${isSelected ? 'bg-gray-900 text-white' : isToday ? 'bg-gray-100 text-gray-900' : 'text-gray-700 active:bg-gray-50'}
                  ${!isSelected && dow === 0 ? 'text-red-400' : ''}
                  ${!isSelected && dow === 6 ? 'text-blue-400' : ''}
                `}
              >
                <span className="text-sm font-medium">{day}</span>
                {hasExpiry && (
                  <span
                    className={`absolute bottom-1.5 w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-gray-900'}`}
                  />
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* 선택된 날짜의 회원 목록 */}
      {selectedDate && (
        <DayMemberList date={selectedDate} members={selectedMembers} />
      )}
    </div>
  )
}

function CalendarSkeleton() {
  return (
    <div className="grid grid-cols-7 gap-y-1 animate-pulse">
      {Array.from({ length: 35 }).map((_, i) => (
        <div key={i} className="flex items-center justify-center py-2 min-h-[44px]">
          <div className="w-7 h-7 bg-gray-100 rounded-xl" />
        </div>
      ))}
    </div>
  )
}

export function PaymentCalendarSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 bg-gray-100 rounded-xl" />
        <div className="h-5 w-24 bg-gray-200 rounded" />
        <div className="w-10 h-10 bg-gray-100 rounded-xl" />
      </div>
      <div className="grid grid-cols-7 mb-1">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-4 mx-1 bg-gray-100 rounded" />
        ))}
      </div>
      <CalendarSkeleton />
    </div>
  )
}
