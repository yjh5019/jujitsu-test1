import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  sendPaymentReminder,
  KakaoError,
} from '@/lib/kakao/index'

// GET /api/cron/payment-reminder
// 매일 00:00 UTC (09:00 KST) Vercel Cron에서 호출
// Vercel은 Authorization: Bearer <CRON_SECRET> 헤더를 자동으로 포함
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: '인증 실패' }, { status: 401 })
  }

  const supabase = createAdminClient()

  // KST 기준 오늘 날짜 (UTC+9)
  const nowKST = new Date(Date.now() + 9 * 60 * 60 * 1000)
  const today = nowKST.toISOString().split('T')[0]

  // D-7, D-3, D-0, D+1, D+3 날짜 계산
  function shiftDate(base: string, days: number): string {
    const d = new Date(base)
    d.setDate(d.getDate() + days)
    return d.toISOString().split('T')[0]
  }

  const targets = [
    { date: shiftDate(today, 7),  dday: 7  },  // D-7: 만료 7일 전
    { date: shiftDate(today, 3),  dday: 3  },  // D-3: 만료 3일 전
    { date: today,                dday: 0  },  // D-0: 만료 당일
    { date: shiftDate(today, -1), dday: -1 },  // D+1: 만료 1일 후 (미납 처리)
    { date: shiftDate(today, -3), dday: -3 },  // D+3: 만료 3일 후 (재안내)
  ]

  const results: { date: string; dday: number; sent: number; expired: number; errors: string[] }[] = []

  for (const { date, dday } of targets) {
    const sent: number[] = []
    const errors: string[] = []
    let expiredCount = 0

    // 해당 날짜 만료 + paid 결제가 있는 회원 조회
    const { data: payments } = await supabase
      .from('payments')
      .select(`
        id,
        member_id,
        gym_id,
        members(id, name, phone, status),
        gyms(name, owner_id, kakao_channel_id,
          users!gyms_owner_id_fkey(phone))
      `)
      .eq('expires_at', date)
      .eq('status', 'paid')

    for (const p of payments ?? []) {
      const member = Array.isArray(p.members) ? p.members[0] : p.members
      const gym = Array.isArray(p.gyms) ? p.gyms[0] : p.gyms
      if (!member?.phone || !gym?.name) continue

      try {
        // D+1: 미납 처리 (members status → expired) + 관장 알림
        if (dday === -1) {
          // 이미 재결제된 경우(당일 이후 paid 결제 존재) 스킵
          const { count } = await supabase
            .from('payments')
            .select('id', { count: 'exact', head: true })
            .eq('member_id', member.id)
            .eq('status', 'paid')
            .gt('expires_at', date)

          if ((count ?? 0) > 0) continue

          await supabase
            .from('members')
            .update({ status: 'expired' })
            .eq('id', member.id)
          expiredCount++

          // 관장에게 미납 알림
          const ownerPhone = (Array.isArray(gym.users) ? gym.users[0] : gym.users)?.phone
          if (ownerPhone) {
            await sendPaymentReminder({
              phone: ownerPhone,
              memberName: member.name,
              gymName: gym.name,
              expiresAt: date,
              dday,
            }).catch(e => errors.push(`관장 알림 실패: ${e.message}`))
          }
        }

        // 회원 알림톡 발송 (D-7, D-3, D-0, D+1, D+3 모두)
        await sendPaymentReminder({
          phone: member.phone,
          memberName: member.name,
          gymName: gym.name,
          expiresAt: date,
          dday,
        })
        sent.push(1)
      } catch (e) {
        if (e instanceof KakaoError) {
          errors.push(`${member.name}: ${e.message}`)
        } else {
          errors.push(`${member.name}: 알 수 없는 오류`)
        }
      }
    }

    results.push({ date, dday, sent: sent.length, expired: expiredCount, errors })
  }

  console.log('[cron/payment-reminder]', JSON.stringify(results))
  return Response.json({ ok: true, results })
}
