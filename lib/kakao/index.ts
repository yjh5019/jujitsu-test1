// 카카오 알림톡 API (카카오 for Business / BizMessage)
// 실서비스: KAKAO_API_KEY, 채널 ID, 템플릿 코드를 환경변수로 관리
// 템플릿은 카카오 비즈니스 채널에서 사전 심사/등록 필요

const KAKAO_API_URL = 'https://kapi.kakao.com'

export class KakaoError extends Error {
  constructor(public code: string, message: string) {
    super(message)
    this.name = 'KakaoError'
  }
}

interface AlimtalkParams {
  to: string           // 수신자 전화번호 (010-XXXX-XXXX 또는 01XXXXXXXXX)
  templateCode: string
  variables: Record<string, string>
}

async function sendAlimtalk(params: AlimtalkParams): Promise<void> {
  const apiKey = process.env.KAKAO_API_KEY
  const channelId = process.env.KAKAO_CHANNEL_ID

  if (!apiKey || !channelId) {
    console.warn('[kakao] KAKAO_API_KEY 또는 KAKAO_CHANNEL_ID 미설정 — 알림톡 스킵')
    return
  }

  const phone = params.to.replace(/-/g, '')

  const res = await fetch(`${KAKAO_API_URL}/v1/api/talk/friends/message/send`, {
    method: 'POST',
    headers: {
      Authorization: `KakaoAK ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      receiver_uuids: [phone],
      template_code: params.templateCode,
      channel_id: channelId,
      template_args: params.variables,
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new KakaoError(String(err.code ?? 'UNKNOWN'), err.msg ?? '카카오 알림톡 발송 실패')
  }
}

// ─── 템플릿별 함수 ────────────────────────────────────────────────────────────

// 결제 만료 안내 (D-7, D-3, D-0, D+3)
export async function sendPaymentReminder(params: {
  phone: string
  memberName: string
  gymName: string
  expiresAt: string  // 'YYYY-MM-DD'
  dday: number       // 양수=D-n, 0=당일, 음수=D+n
}): Promise<void> {
  const ddayLabel =
    params.dday > 0 ? `D-${params.dday}` :
    params.dday === 0 ? '오늘' :
    `D+${Math.abs(params.dday)}`

  await sendAlimtalk({
    to: params.phone,
    templateCode: process.env.KAKAO_TMPL_PAYMENT_REMINDER ?? 'PAYMENT_REMINDER',
    variables: {
      '#{회원명}': params.memberName,
      '#{도장명}': params.gymName,
      '#{만료일}': params.expiresAt,
      '#{D-day}': ddayLabel,
    },
  })
}

// 결제 완료 안내
export async function sendPaymentSuccess(params: {
  phone: string
  memberName: string
  gymName: string
  amount: number
  expiresAt: string
}): Promise<void> {
  await sendAlimtalk({
    to: params.phone,
    templateCode: process.env.KAKAO_TMPL_PAYMENT_SUCCESS ?? 'PAYMENT_SUCCESS',
    variables: {
      '#{회원명}': params.memberName,
      '#{도장명}': params.gymName,
      '#{금액}': `${(params.amount / 10000).toFixed(0)}만원`,
      '#{만료일}': params.expiresAt,
    },
  })
}

// 결제 실패 안내
export async function sendPaymentFailed(params: {
  phone: string
  memberName: string
  gymName: string
  failReason?: string
}): Promise<void> {
  await sendAlimtalk({
    to: params.phone,
    templateCode: process.env.KAKAO_TMPL_PAYMENT_FAILED ?? 'PAYMENT_FAILED',
    variables: {
      '#{회원명}': params.memberName,
      '#{도장명}': params.gymName,
      '#{실패사유}': params.failReason ?? '카드사 승인 거절',
    },
  })
}

// 벨트 승급 축하
export async function sendBeltPromotion(params: {
  phone: string
  memberName: string
  gymName: string
  newBelt: string
}): Promise<void> {
  const BELT_KO: Record<string, string> = {
    white: '화이트', blue: '블루', purple: '퍼플', brown: '브라운', black: '블랙',
  }
  await sendAlimtalk({
    to: params.phone,
    templateCode: process.env.KAKAO_TMPL_BELT_PROMOTION ?? 'BELT_PROMOTION',
    variables: {
      '#{회원명}': params.memberName,
      '#{도장명}': params.gymName,
      '#{승급벨트}': BELT_KO[params.newBelt] ?? params.newBelt,
    },
  })
}

// 체험 신청 접수 (관장용)
export async function sendTrialRequest(params: {
  ownerPhone: string
  gymName: string
  applicantName: string
  applicantPhone: string
  message?: string
}): Promise<void> {
  await sendAlimtalk({
    to: params.ownerPhone,
    templateCode: process.env.KAKAO_TMPL_TRIAL_REQUEST ?? 'TRIAL_REQUEST',
    variables: {
      '#{도장명}': params.gymName,
      '#{신청자명}': params.applicantName,
      '#{신청자연락처}': params.applicantPhone,
      '#{메시지}': params.message ?? '없음',
    },
  })
}
