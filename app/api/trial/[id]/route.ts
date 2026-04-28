import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const VALID_STATUSES = ['pending', 'contacted', 'registered', 'dropped'] as const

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

  const { status } = await request.json()
  if (!VALID_STATUSES.includes(status)) {
    return Response.json({ error: '유효하지 않은 상태값입니다.' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('trial_requests')
    .update({ status })
    .eq('id', id)
    .eq('gym_id', userData.gym_id)
    .select()
    .single()

  if (error || !data) return Response.json({ error: '신청 건을 찾을 수 없습니다.' }, { status: 404 })
  return Response.json({ trial: data })
}
