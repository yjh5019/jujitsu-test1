'use client'

import { useState } from 'react'

export interface ScheduleItem {
  id: string
  title: string
  day_of_week: number[]
  start_time: string
  duration_min: number
}

const DAY_LABELS: Record<number, string> = {
  1: '월', 2: '화', 3: '수', 4: '목', 5: '금', 6: '토', 7: '일',
}
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7]

function formatTime(t: string) {
  return t.slice(0, 5)
}

interface FormState {
  title: string
  day_of_week: number[]
  start_time: string
  duration_min: string
}

const DEFAULT_FORM: FormState = { title: '', day_of_week: [], start_time: '10:00', duration_min: '90' }

export function ScheduleListSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[...Array(3)].map((_, i) => (
        <div key={i}>
          <div className="h-4 w-16 bg-gray-200 rounded mb-2" />
          <div className="space-y-2">
            {[...Array(2)].map((_, j) => (
              <div key={j} className="bg-white rounded-2xl p-4 border border-gray-100">
                <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
                <div className="h-3 w-20 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ScheduleList({ initial }: { initial: ScheduleItem[] }) {
  const [schedules, setSchedules] = useState(initial)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(DEFAULT_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // 요일별 그룹 (빈 요일은 숨김)
  const byDay = ALL_DAYS.map(day => ({
    day,
    label: DAY_LABELS[day],
    items: schedules
      .filter(s => s.day_of_week.includes(day))
      .sort((a, b) => a.start_time.localeCompare(b.start_time)),
  })).filter(g => g.items.length > 0)

  function openAdd() {
    setEditingId(null)
    setForm(DEFAULT_FORM)
    setError('')
    setShowForm(true)
  }

  function openEdit(s: ScheduleItem) {
    setEditingId(s.id)
    setForm({
      title: s.title,
      day_of_week: [...s.day_of_week],
      start_time: formatTime(s.start_time),
      duration_min: String(s.duration_min),
    })
    setError('')
    setShowForm(true)
  }

  function toggleDay(day: number) {
    setForm(prev => ({
      ...prev,
      day_of_week: prev.day_of_week.includes(day)
        ? prev.day_of_week.filter(d => d !== day)
        : [...prev.day_of_week, day].sort((a, b) => a - b),
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.title.trim()) return setError('수업명을 입력해주세요.')
    if (form.day_of_week.length === 0) return setError('요일을 하나 이상 선택해주세요.')
    if (!form.start_time) return setError('시작 시간을 입력해주세요.')

    setLoading(true)
    try {
      const body = {
        title: form.title.trim(),
        day_of_week: form.day_of_week,
        start_time: form.start_time,
        duration_min: Number(form.duration_min) || 90,
      }

      if (editingId) {
        const res = await fetch(`/api/schedules/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        const data = await res.json()
        if (!res.ok) return setError(data.error ?? '수정에 실패했습니다.')
        setSchedules(prev => prev.map(s => s.id === editingId ? data.schedule : s))
      } else {
        const res = await fetch('/api/schedules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        const data = await res.json()
        if (!res.ok) return setError(data.error ?? '등록에 실패했습니다.')
        setSchedules(prev => [...prev, data.schedule].sort((a, b) => a.start_time.localeCompare(b.start_time)))
      }

      setShowForm(false)
      setEditingId(null)
      setForm(DEFAULT_FORM)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('수업을 삭제하시겠습니까?')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/schedules/${id}`, { method: 'DELETE' })
      if (res.ok) setSchedules(prev => prev.filter(s => s.id !== id))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* 요일별 목록 */}
      {byDay.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-3xl mb-3">🥋</p>
          <p className="text-sm text-gray-500">등록된 수업이 없습니다.</p>
        </div>
      ) : (
        byDay.map(group => (
          <div key={group.day}>
            <h2 className="text-sm font-semibold text-gray-500 mb-2">{group.label}요일</h2>
            <div className="space-y-2">
              {group.items.map(s => (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl px-4 py-3 border border-gray-100 shadow-sm flex items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{s.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500">{formatTime(s.start_time)}</span>
                      <span className="text-xs text-gray-300">·</span>
                      <span className="text-xs text-gray-500">{s.duration_min}분</span>
                      <span className="text-xs text-gray-300">·</span>
                      <span className="text-xs text-gray-400">
                        {s.day_of_week.map(d => DAY_LABELS[d]).join('·')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-2 rounded-xl text-gray-400 active:bg-gray-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      disabled={deletingId === s.id}
                      className="p-2 rounded-xl text-red-400 active:bg-red-50 min-h-[44px] min-w-[44px] flex items-center justify-center disabled:opacity-40"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* 수업 등록 버튼 */}
      {!showForm && (
        <button
          onClick={openAdd}
          className="w-full py-3 border-2 border-dashed border-gray-200 rounded-2xl text-sm font-medium text-gray-400 active:bg-gray-50 flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          수업 등록
        </button>
      )}

      {/* 등록/수정 폼 */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4"
        >
          <h3 className="text-sm font-bold text-gray-900">
            {editingId ? '수업 수정' : '수업 등록'}
          </h3>

          {/* 수업명 */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">수업명 *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              placeholder="예) 기초반, 심화반"
              className={inputClass}
            />
          </div>

          {/* 요일 선택 */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">요일 * (복수 선택 가능)</label>
            <div className="flex gap-2 flex-wrap">
              {ALL_DAYS.map(day => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`w-10 h-10 rounded-xl text-sm font-semibold transition-colors ${
                    form.day_of_week.includes(day)
                      ? 'bg-gray-900 text-white'
                      : 'bg-gray-100 text-gray-600 active:bg-gray-200'
                  }`}
                >
                  {DAY_LABELS[day]}
                </button>
              ))}
            </div>
          </div>

          {/* 시작 시간 + 진행 시간 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">시작 시간 *</label>
              <input
                type="time"
                value={form.start_time}
                onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">진행 시간 (분)</label>
              <input
                type="number"
                value={form.duration_min}
                onChange={e => setForm(p => ({ ...p, duration_min: e.target.value }))}
                min={10}
                max={300}
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => { setShowForm(false); setError('') }}
              className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 active:bg-gray-50 min-h-[44px]"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 bg-gray-900 text-white rounded-xl text-sm font-semibold active:bg-gray-700 disabled:opacity-50 min-h-[44px] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  저장 중...
                </>
              ) : editingId ? '수정 완료' : '등록 완료'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

const inputClass = 'w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 min-h-[44px]'
