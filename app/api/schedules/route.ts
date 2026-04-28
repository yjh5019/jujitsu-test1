import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const revalidate = 3600

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id').eq('id', user.id).single()
  if (!userData) return Response.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { data, error } = await supabase
    .from('schedules')
    .select('id, title, day_of_week, start_time, duration_min, created_at')
    .eq('gym_id', userData.gym_id)
    .order('start_time', { ascending: true })

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ schedules: data })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const body = await request.json()
  const { title, day_of_week, start_time, duration_min } = body

  if (!title?.trim()) return Response.json({ error: '수업명을 입력해주세요.' }, { status: 400 })
  if (!Array.isArray(day_of_week) || day_of_week.length === 0) {
    return Response.json({ error: '요일을 하나 이상 선택해주세요.' }, { status: 400 })
  }
  if (!start_time) return Response.json({ error: '시작 시간을 입력해주세요.' }, { status: 400 })

  const { data, error } = await supabase
    .from('schedules')
    .insert({
      gym_id: userData.gym_id,
      title: title.trim(),
      day_of_week,
      start_time,
      duration_min: Number(duration_min) || 90,
    })
    .select()
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ schedule: data }, { status: 201 })
}
