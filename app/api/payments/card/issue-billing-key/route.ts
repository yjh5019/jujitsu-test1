import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { issueBillingKey, TossError } from '@/lib/toss/client'

// POST /api/payments/card/issue-billing-key
// 토스페이먼츠 빌링키 발급 후 billing_keys 테이블 저장 (회원용)
export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData) return Response.json({ error: '사용자 정보를 찾을 수 없습니다.' }, { status: 403 })

  const body = await request.json()
  const { authKey, customerKey, member_id } = body

  if (!authKey?.trim()) return Response.json({ error: 'authKey가 필요합니다.' }, { status: 400 })
  if (!customerKey?.trim()) return Response.json({ error: 'customerKey가 필요합니다.' }, { status: 400 })

  // member_id가 주어진 경우 gym 소속 확인
  let resolvedMemberId = member_id
  if (!resolvedMemberId && userData.role === 'member') {
    const { data: memberData } = await supabase
      .from('members').select('id').eq('user_id', user.id).single()
    if (!memberData) return Response.json({ error: '회원 정보를 찾을 수 없습니다.' }, { status: 404 })
    resolvedMemberId = memberData.id
  }

  if (!resolvedMemberId) return Response.json({ error: 'member_id가 필요합니다.' }, { status: 400 })

  // 소속 확인
  const { data: member } = await supabase
    .from('members').select('id, gym_id').eq('id', resolvedMemberId).single()
  if (!member || member.gym_id !== userData.gym_id)
    return Response.json({ error: '회원을 찾을 수 없습니다.' }, { status: 404 })

  try {
    const result = await issueBillingKey(authKey, customerKey)

    // 기존 활성 빌링키 비활성화
    await supabase
      .from('billing_keys')
      .update({ is_active: false })
      .eq('member_id', resolvedMemberId)
      .eq('is_active', true)

    const { data: billingKey, error } = await supabase
      .from('billing_keys')
      .insert({
        gym_id: member.gym_id,
        member_id: resolvedMemberId,
        billing_key: result.billingKey,
        customer_key: customerKey,
        card_company: result.cardCompany,
        card_number: result.cardNumber,
        is_active: true,
      })
      .select()
      .single()

    if (error) return Response.json({ error: error.message }, { status: 500 })
    return Response.json({ billingKey }, { status: 201 })
  } catch (e) {
    if (e instanceof TossError)
      return Response.json({ error: e.message, code: e.code }, { status: 400 })
    throw e
  }
}
