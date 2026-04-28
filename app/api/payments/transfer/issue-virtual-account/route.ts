import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { issueVirtualAccount, TossError } from '@/lib/toss/client'

// POST /api/payments/transfer/issue-virtual-account
export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData) return Response.json({ error: '사용자 정보를 찾을 수 없습니다.' }, { status: 403 })

  const body = await request.json()
  const { member_id } = body
  if (!member_id) return Response.json({ error: 'member_id가 필요합니다.' }, { status: 400 })

  // 회원 확인
  const { data: member } = await supabase
    .from('members')
    .select('id, name, gym_id, payment_type')
    .eq('id', member_id)
    .eq('gym_id', userData.gym_id)
    .single()
  if (!member) return Response.json({ error: '회원을 찾을 수 없습니다.' }, { status: 404 })

  // 도장 수강료 조회
  const { data: gym } = await supabase
    .from('gyms')
    .select('monthly_fee_transfer, name')
    .eq('id', userData.gym_id)
    .single()

  const amount = gym?.monthly_fee_transfer ?? 160000
  const orderId = `order_${member_id}_${Date.now()}`

  // 만료일 = 오늘 + 1개월
  const expires = new Date()
  expires.setMonth(expires.getMonth() + 1)
  const expiresAt = expires.toISOString().split('T')[0]

  try {
    const result = await issueVirtualAccount({
      amount,
      orderId,
      orderName: `${gym?.name ?? '도장'} 수강료`,
      customerName: member.name,
      bank: '88', // 신한은행 기본값 (실제 서비스에서는 회원이 선택)
    })

    const { data: payment, error } = await supabase
      .from('payments')
      .insert({
        gym_id: userData.gym_id,
        member_id,
        amount,
        payment_type: 'transfer',
        status: 'pending',
        expires_at: expiresAt,
        toss_payment_key: result.paymentKey,
        toss_order_id: result.orderId,
        virtual_account_number: result.virtualAccount.accountNumber,
      })
      .select()
      .single()

    if (error) return Response.json({ error: error.message }, { status: 500 })

    return Response.json({
      payment,
      virtualAccount: result.virtualAccount,
    }, { status: 201 })
  } catch (e) {
    if (e instanceof TossError)
      return Response.json({ error: e.message, code: e.code }, { status: 400 })
    throw e
  }
}
