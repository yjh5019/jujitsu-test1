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
  if (!res.ok) {
    throw new TossError(data.code ?? 'UNKNOWN', data.message ?? '토스페이먼츠 오류')
  }
  return data as T
}

export class TossError extends Error {
  constructor(public code: string, message: string) {
    super(message)
    this.name = 'TossError'
  }
}

export interface BillingKeyResponse {
  billingKey: string
  customerKey: string
  cardCompany: string
  cardNumber: string
  authenticatedAt: string
}

export interface ChargeResponse {
  paymentKey: string
  orderId: string
  status: string
  totalAmount: number
  approvedAt: string
}

export interface VirtualAccountResponse {
  paymentKey: string
  orderId: string
  status: string
  totalAmount: number
  virtualAccount: {
    accountNumber: string
    bankCode: string
    bankName: string
    dueDate: string
  }
}

// 빌링키 발급 (카드 정기결제 등록)
export async function issueBillingKey(authKey: string, customerKey: string): Promise<BillingKeyResponse> {
  return tossRequest<BillingKeyResponse>('/billing/authorizations/issue', {
    method: 'POST',
    body: JSON.stringify({ authKey, customerKey }),
  })
}

// 빌링키로 즉시 결제
export async function chargeBillingKey(
  billingKey: string,
  params: { customerKey: string; amount: number; orderId: string; orderName: string }
): Promise<ChargeResponse> {
  return tossRequest<ChargeResponse>(`/billing/${billingKey}`, {
    method: 'POST',
    body: JSON.stringify(params),
  })
}

// 가상계좌 발급
export async function issueVirtualAccount(params: {
  amount: number
  orderId: string
  orderName: string
  customerName: string
  bank: string          // 은행 코드 (예: 신한=88)
  validHours?: number   // 입금 유효시간 (기본 72시간)
}): Promise<VirtualAccountResponse> {
  return tossRequest<VirtualAccountResponse>('/virtual-accounts', {
    method: 'POST',
    body: JSON.stringify({
      ...params,
      validHours: params.validHours ?? 72,
    }),
  })
}

// 토스 웹훅 시그니처 검증
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.TOSS_WEBHOOK_SECRET
  if (!secret) return false
  const crypto = require('crypto')
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('base64')
  return expected === signature
}
