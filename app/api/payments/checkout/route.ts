import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(_request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  // Get member
  const { data: member } = await supabase
    .from('members')
    .select('id, name, payment_type, gym_id')
    .eq('user_id', user.id)
    .single()
  if (!member) return Response.json({ error: '회원 정보를 찾을 수 없습니다.' }, { status: 404 })

  // Get gym fee
  const { data: gym } = await supabase
    .from('gyms')
    .select('name, monthly_fee_card, monthly_fee_transfer')
    .eq('id', member.gym_id)
    .single()
  if (!gym) return Response.json({ error: '도장 정보를 찾을 수 없습니다.' }, { status: 404 })

  const amount = member.payment_type === 'card'
    ? (gym.monthly_fee_card ?? 180000)
    : (gym.monthly_fee_transfer ?? 160000)

  // Calculate expires_at: extend from latest paid expiry if it's in the future
  const { data: latestPaid } = await supabase
    .from('payments')
    .select('expires_at')
    .eq('member_id', member.id)
    .eq('status', 'paid')
    .order('expires_at', { ascending: false })
    .limit(1)
    .single()

  const today = new Date()
  const baseDate = latestPaid && new Date(latestPaid.expires_at) > today
    ? new Date(latestPaid.expires_at)
    : today

  const expiresDate = new Date(baseDate)
  expiresDate.setMonth(expiresDate.getMonth() + 1)
  const expiresAt = expiresDate.toISOString().split('T')[0]

  // Create pending payment
  const orderId = `manual-${member.id.slice(0, 8)}-${Date.now()}`

  const { data: payment, error } = await supabase
    .from('payments')
    .insert({
      gym_id: member.gym_id,
      member_id: member.id,
      amount,
      payment_type: 'card',
      status: 'pending',
      toss_order_id: orderId,
      expires_at: expiresAt,
    })
    .select()
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })

  return Response.json({
    orderId,
    amount,
    customerName: member.name,
    orderName: `${gym.name} 월 회비`,
    paymentId: payment.id,
  })
}
