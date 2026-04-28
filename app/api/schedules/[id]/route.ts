import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const body = await request.json()
  const updates: Record<string, unknown> = {}

  if (body.title !== undefined) {
    if (!body.title?.trim()) return Response.json({ error: '수업명을 입력해주세요.' }, { status: 400 })
    updates.title = body.title.trim()
  }
  if (body.day_of_week !== undefined) {
    if (!Array.isArray(body.day_of_week) || body.day_of_week.length === 0) {
      return Response.json({ error: '요일을 하나 이상 선택해주세요.' }, { status: 400 })
    }
    updates.day_of_week = body.day_of_week
  }
  if (body.start_time !== undefined) {
    if (!body.start_time) return Response.json({ error: '시작 시간을 입력해주세요.' }, { status: 400 })
    updates.start_time = body.start_time
  }
  if (body.duration_min !== undefined) updates.duration_min = Number(body.duration_min) || 90

  const { data, error } = await supabase
    .from('schedules')
    .update(updates)
    .eq('id', id)
    .eq('gym_id', userData.gym_id)
    .select()
    .single()

  if (error || !data) return Response.json({ error: '수업을 찾을 수 없습니다.' }, { status: 404 })
  return Response.json({ schedule: data })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const { error } = await supabase
    .from('schedules')
    .delete()
    .eq('id', id)
    .eq('gym_id', userData.gym_id)

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}
