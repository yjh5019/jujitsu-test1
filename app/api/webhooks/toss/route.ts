import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyWebhookSignature } from '@/lib/toss/client'

// POST /api/webhooks/toss
// 토스페이먼츠 웹훅: 가상계좌 입금 확인 + 정기결제 결과 처리
export async function POST(request: NextRequest) {
  const rawBody = await request.text()

  // 웹훅 시그니처 검증
  const signature = request.headers.get('toss-signature') ?? ''
  if (signature && !verifyWebhookSignature(rawBody, signature)) {
    return Response.json({ error: '유효하지 않은 웹훅 요청입니다.' }, { status: 401 })
  }

  let event: Record<string, unknown>
  try {
    event = JSON.parse(rawBody)
  } catch {
    return Response.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { eventType, data } = event as {
    eventType: string
    data: Record<string, unknown>
  }

  try {
    switch (eventType) {
      // 가상계좌 입금 완료
      case 'VIRTUAL_ACCOUNT_DEPOSIT': {
        const orderId = data.orderId as string
        const paymentKey = data.paymentKey as string

        const { data: payment, error: findErr } = await supabase
          .from('payments')
          .select('id, member_id, gym_id, expires_at')
          .eq('toss_order_id', orderId)
          .single()

        if (findErr || !payment) {
          console.error('웹훅 - 결제 내역 없음:', orderId)
          return Response.json({ ok: true }) // 재시도 방지를 위해 200 반환
        }

        await supabase
          .from('payments')
          .update({
            status: 'paid',
            paid_at: new Date().toISOString(),
            toss_payment_key: paymentKey,
          })
          .eq('id', payment.id)

        // 회원 status active로 업데이트
        await supabase
          .from('members')
          .update({ status: 'active' })
          .eq('id', payment.member_id)

        break
      }

      // 카드 정기결제 완료
      case 'PAYMENT_STATUS_CHANGED': {
        const status = data.status as string
        const orderId = data.orderId as string
        const paymentKey = data.paymentKey as string

        if (status === 'DONE') {
          await supabase
            .from('payments')
            .update({
              status: 'paid',
              paid_at: new Date().toISOString(),
              toss_payment_key: paymentKey,
            })
            .eq('toss_order_id', orderId)
        } else if (status === 'CANCELED' || status === 'ABORTED') {
          await supabase
            .from('payments')
            .update({ status: 'failed' })
            .eq('toss_order_id', orderId)
        }
        break
      }

      // 결제 취소 (환불)
      case 'PAYMENT_CANCELED': {
        const orderId = data.orderId as string
        await supabase
          .from('payments')
          .update({ status: 'refunded' })
          .eq('toss_order_id', orderId)
        break
      }

      default:
        // 처리하지 않는 이벤트는 200 반환 (재시도 방지)
        break
    }
  } catch (err) {
    console.error('웹훅 처리 오류:', err)
    return Response.json({ error: '처리 중 오류가 발생했습니다.' }, { status: 500 })
  }

  return Response.json({ ok: true })
}
