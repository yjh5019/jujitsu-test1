import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function getOwnerGymId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: userData } = await supabase
    .from('users')
    .select('gym_id, role')
    .eq('id', user.id)
    .single()

  if (!userData || userData.role !== 'owner') return null
  return userData.gym_id as string
}

// GET /api/members/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const gymId = await getOwnerGymId(supabase)
  if (!gymId) return Response.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { data: member, error } = await supabase
    .from('members')
    .select(`
      id, name, phone, belt, belt_degree, payment_type, status, joined_at, memo,
      belt_history(id, belt, degree, promoted_at, note, created_at),
      payments(id, amount, payment_type, status, paid_at, expires_at, created_at),
      billing_keys(id, card_company, card_number, is_active)
    `)
    .eq('id', id)
    .eq('gym_id', gymId)
    .single()

  if (error || !member) {
    return Response.json({ error: '회원을 찾을 수 없습니다.' }, { status: 404 })
  }

  return Response.json({ member })
}

// PATCH /api/members/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const gymId = await getOwnerGymId(supabase)
  if (!gymId) return Response.json({ error: '권한이 없습니다.' }, { status: 403 })

  // 해당 회원이 이 도장 소속인지 확인
  const { data: existing } = await supabase
    .from('members')
    .select('id')
    .eq('id', id)
    .eq('gym_id', gymId)
    .single()

  if (!existing) return Response.json({ error: '회원을 찾을 수 없습니다.' }, { status: 404 })

  const body = await request.json()

  // promote 액션 처리
  if (body._action === 'promote') {
    const { belt, degree = 0, note } = body
    if (!['white', 'blue', 'purple', 'brown', 'black'].includes(belt)) {
      return Response.json({ error: '올바른 벨트를 선택해주세요.' }, { status: 400 })
    }

    const { error: historyError } = await supabase.from('belt_history').insert({
      gym_id: gymId,
      member_id: id,
      belt,
      degree,
      promoted_at: new Date().toISOString().split('T')[0],
      note: note?.trim() || null,
    })
    if (historyError) return Response.json({ error: historyError.message }, { status: 500 })

    const { data: updated, error: updateError } = await supabase
      .from('members')
      .update({ belt, belt_degree: degree })
      .eq('id', id)
      .select()
      .single()

    if (updateError) return Response.json({ error: updateError.message }, { status: 500 })
    return Response.json({ member: updated })
  }

  // 일반 정보 수정
  const allowed: Record<string, unknown> = {}
  const fields = ['name', 'phone', 'belt', 'payment_type', 'status', 'memo'] as const
  for (const f of fields) {
    if (body[f] !== undefined) allowed[f] = body[f]
  }

  if (allowed.phone) {
    const cleaned = String(allowed.phone).replace(/-/g, '')
    if (!/^01[0-9]{8,9}$/.test(cleaned)) {
      return Response.json({ error: '올바른 전화번호 형식이 아닙니다.' }, { status: 400 })
    }
    allowed.phone = cleaned
  }

  const { data: updated, error: updateError } = await supabase
    .from('members')
    .update(allowed)
    .eq('id', id)
    .select()
    .single()

  if (updateError) return Response.json({ error: updateError.message }, { status: 500 })
  return Response.json({ member: updated })
}
