// lib/toss/client.ts의 모든 함수 재익스포트
export {
  TossError,
  issueBillingKey,
  chargeBillingKey,
  issueVirtualAccount,
  verifyWebhookSignature,
  type BillingKeyResponse,
  type ChargeResponse,
  type VirtualAccountResponse,
} from './client'

import { TossError } from './client'

const TOSS_API_BASE = 'https://api.tosspayments.com/v1'

function authHeader() {
  const key = process.env.TOSS_SECRET_KEY!
  return 'Basic ' + Buffer.from(key + ':').toString('base64')
}

async function tossRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${TOSS_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const data = await res.json()
  if (!res.ok) throw new TossError(data.code ?? 'UNKNOWN', data.message ?? '토스페이먼츠 오류')
  return data as T
}

export interface CancelResponse {
  paymentKey: string
  orderId: string
  status: string
  cancels: {
    cancelAmount: number
    cancelReason: string
    canceledAt: string
  }[]
}

// 결제 취소 (환불)
export async function cancelPayment(
  paymentKey: string,
  cancelReason: string,
  cancelAmount?: number   // 생략 시 전액 취소
): Promise<CancelResponse> {
  const body: Record<string, unknown> = { cancelReason }
  if (cancelAmount !== undefined) body.cancelAmount = cancelAmount

  return tossRequest<CancelResponse>(`/payments/${paymentKey}/cancel`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}
