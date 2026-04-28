import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { chargeBillingKey, TossError } from '@/lib/toss/index'
import {
  sendPaymentSuccess,
  sendPaymentFailed,
  KakaoError,
} from '@/lib/kakao/index'

// GET /api/cron/billing
// 매일 01:00 UTC (10:00 KST) Vercel Cron에서 호출
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: '인증 실패' }, { status: 401 })
  }

  const supabase = createAdminClient()

  // KST 기준 오늘 날짜
  const nowKST = new Date(Date.now() + 9 * 60 * 60 * 1000)
  const today = nowKST.toISOString().split('T')[0]

  // 오늘 만료 + paid 상태인 결제 중 활성 billing_key가 등록된 회원 조회
  const { data: payments } = await supabase
    .from('payments')
    .select(`
      id,
      member_id,
      gym_id,
      amount,
      members(id, name, phone, status),
      gyms(name, owner_id, users!gyms_owner_id_fkey(phone)),
      billing_keys!inner(billing_key, customer_key)
    `)
    .eq('expires_at', today)
    .eq('status', 'paid')
    .eq('billing_keys.is_active', true)

  const results: { memberId: string; name: string; status: 'success' | 'failed'; error?: string }[] = []

  for (const p of payments ?? []) {
    const member = Array.isArray(p.members) ? p.members[0] : p.members
    const gym = Array.isArray(p.gyms) ? p.gyms[0] : p.gyms
    const billingKey = Array.isArray(p.billing_keys) ? p.billing_keys[0] : p.billing_keys

    if (!member || !gym || !billingKey?.billing_key || !billingKey?.customer_key) continue

    // 다음달 만료일 계산
    const expiresDate = new Date(today)
    expiresDate.setMonth(expiresDate.getMonth() + 1)
    const nextExpires = expiresDate.toISOString().split('T')[0]

    const orderId = `auto-${p.member_id}-${today}`

    try {
      const charge = await chargeBillingKey(billingKey.billing_key, {
        customerKey: billingKey.customer_key,
        amount: p.amount,
        orderId,
        orderName: `${gym.name} 월 회비`,
      })

      // 결제 성공: payments INSERT
      await supabase.from('payments').insert({
        member_id: p.member_id,
        gym_id: p.gym_id,
        amount: p.amount,
        payment_type: 'card',
        status: 'paid',
        toss_payment_key: charge.paymentKey,
        toss_order_id: charge.orderId,
        paid_at: new Date().toISOString(),
        expires_at: nextExpires,
      })

      // 회원 알림
      if (member.phone) {
        await sendPaymentSuccess({
          phone: member.phone,
          memberName: member.name,
          gymName: gym.name,
          amount: p.amount,
          expiresAt: nextExpires,
        }).catch(() => {})
      }

      results.push({ memberId: p.member_id, name: member.name, status: 'success' })
    } catch (e) {
      const errMsg = e instanceof TossError ? e.message : '알 수 없는 오류'

      // 결제 실패: payments INSERT
      await supabase.from('payments').insert({
        member_id: p.member_id,
        gym_id: p.gym_id,
        amount: p.amount,
        payment_type: 'card',
        status: 'failed',
        toss_order_id: orderId,
        paid_at: null,
        expires_at: today,
      })

      // 회원 실패 알림
      if (member.phone) {
        await sendPaymentFailed({
          phone: member.phone,
          memberName: member.name,
          gymName: gym.name,
          failReason: errMsg,
        }).catch(() => {})
      }

      // 관장 실패 알림
      const ownerPhone = (Array.isArray(gym.users) ? gym.users[0] : gym.users)?.phone
      if (ownerPhone) {
        await sendPaymentFailed({
          phone: ownerPhone,
          memberName: member.name,
          gymName: gym.name,
          failReason: errMsg,
        }).catch((ne: unknown) => {
          if (!(ne instanceof KakaoError)) throw ne
        })
      }

      results.push({ memberId: p.member_id, name: member.name, status: 'failed', error: errMsg })
    }
  }

  console.log('[cron/billing]', JSON.stringify(results))
  return Response.json({ ok: true, results })
}
