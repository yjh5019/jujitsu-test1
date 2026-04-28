import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const { data: gym, error } = await supabase
    .from('gyms')
    .select('id, name, slug, phone, address, monthly_fee_card, monthly_fee_transfer, kakao_channel_id')
    .eq('id', userData.gym_id)
    .single()

  if (error || !gym) return Response.json({ error: '도장 정보를 찾을 수 없습니다.' }, { status: 404 })
  return Response.json({ gym })
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const body = await request.json()
  const { name, phone, address, monthly_fee_card, monthly_fee_transfer, kakao_channel_id } = body

  if (!name?.trim()) return Response.json({ error: '도장명을 입력해주세요.' }, { status: 400 })

  if (monthly_fee_card !== undefined && (isNaN(Number(monthly_fee_card)) || Number(monthly_fee_card) < 0)) {
    return Response.json({ error: '올바른 카드 수강료를 입력해주세요.' }, { status: 400 })
  }
  if (monthly_fee_transfer !== undefined && (isNaN(Number(monthly_fee_transfer)) || Number(monthly_fee_transfer) < 0)) {
    return Response.json({ error: '올바른 계좌이체 수강료를 입력해주세요.' }, { status: 400 })
  }

  const updates: Record<string, unknown> = { name: name.trim() }
  if (phone !== undefined) updates.phone = phone?.trim() || null
  if (address !== undefined) updates.address = address?.trim() || null
  if (monthly_fee_card !== undefined) updates.monthly_fee_card = Number(monthly_fee_card)
  if (monthly_fee_transfer !== undefined) updates.monthly_fee_transfer = Number(monthly_fee_transfer)
  if (kakao_channel_id !== undefined) updates.kakao_channel_id = kakao_channel_id?.trim() || null

  const { data: gym, error } = await supabase
    .from('gyms')
    .update(updates)
    .eq('id', userData.gym_id)
    .select('id, name, slug, phone, address, monthly_fee_card, monthly_fee_transfer, kakao_channel_id')
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ gym })
}
