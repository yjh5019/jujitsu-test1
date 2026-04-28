import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  sendPaymentReminder,
  sendPaymentFailed,
  sendBeltPromotion,
  KakaoError,
} from '@/lib/kakao/index'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('gym_id, role').eq('id', user.id).single()
  if (!userData || userData.role !== 'owner') {
    return Response.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const body = await request.json()
  const { member_ids, template, params = {} } = body

  if (!Array.isArray(member_ids) || member_ids.length === 0) {
    return Response.json({ error: '회원을 선택해주세요.' }, { status: 400 })
  }
  if (!template) return Response.json({ error: '알림 유형을 선택해주세요.' }, { status: 400 })

  // 해당 도장 소속 회원만 조회
  const { data: members } = await supabase
    .from('members')
    .select(`
      id, name, phone,
      payments(status, expires_at)
    `)
    .eq('gym_id', userData.gym_id)
    .in('id', member_ids)

  if (!members || members.length === 0) {
    return Response.json({ error: '대상 회원을 찾을 수 없습니다.' }, { status: 404 })
  }

  // 도장명 조회
  const { data: gym } = await supabase
    .from('gyms').select('name').eq('id', userData.gym_id).single()
  const gymName = gym?.name ?? ''

  const kstToday = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split('T')[0]
  const sent: string[] = []
  const errors: string[] = []

  for (const member of members) {
    if (!member.phone) {
      errors.push(`${member.name}: 전화번호 없음`)
      continue
    }

    try {
      switch (template) {
        case 'payment_reminder': {
          const latestPaid = (member.payments ?? [])
            .filter((p: { status: string }) => p.status === 'paid')
            .sort((a: { expires_at: string }, b: { expires_at: string }) =>
              b.expires_at.localeCompare(a.expires_at)
            )[0]

          const expiresAt = latestPaid?.expires_at ?? kstToday
          const dday = params.dday !== undefined
            ? Number(params.dday)
            : Math.ceil(
                (new Date(expiresAt).getTime() - new Date(kstToday).getTime()) /
                (1000 * 60 * 60 * 24)
              )

          await sendPaymentReminder({
            phone: member.phone,
            memberName: member.name,
            gymName,
            expiresAt,
            dday,
          })
          break
        }

        case 'belt_promotion': {
          if (!params.newBelt) {
            errors.push(`${member.name}: 벨트 정보 없음`)
            continue
          }
          await sendBeltPromotion({
            phone: member.phone,
            memberName: member.name,
            gymName,
            newBelt: params.newBelt,
          })
          break
        }

        case 'payment_failed': {
          await sendPaymentFailed({
            phone: member.phone,
            memberName: member.name,
            gymName,
            failReason: params.failReason,
          })
          break
        }

        default:
          errors.push(`${member.name}: 지원하지 않는 템플릿 (${template})`)
          continue
      }

      sent.push(member.name)
    } catch (e) {
      const msg = e instanceof KakaoError ? e.message : '알 수 없는 오류'
      errors.push(`${member.name}: ${msg}`)
    }
  }

  console.log('[notifications/send]', { template, sent: sent.length, errors })
  return Response.json({ ok: true, sent: sent.length, errors })
}
