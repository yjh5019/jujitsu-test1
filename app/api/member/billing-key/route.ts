import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: member } = await supabase
    .from('members').select('id').eq('user_id', user.id).single()
  if (!member) return Response.json({ error: '회원 정보를 찾을 수 없습니다.' }, { status: 404 })

  const { id, is_active } = await request.json()
  if (typeof is_active !== 'boolean') {
    return Response.json({ error: '잘못된 요청입니다.' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('billing_keys')
    .update({ is_active })
    .eq('id', id)
    .eq('member_id', member.id)
    .select()
    .single()

  if (error || !data) return Response.json({ error: '카드 정보를 찾을 수 없습니다.' }, { status: 404 })
  return Response.json({ billing_key: data })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: member } = await supabase
    .from('members').select('id').eq('user_id', user.id).single()
  if (!member) return Response.json({ error: '회원 정보를 찾을 수 없습니다.' }, { status: 404 })

  const { id } = await request.json()

  const { error } = await supabase
    .from('billing_keys')
    .delete()
    .eq('id', id)
    .eq('member_id', member.id)

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}
