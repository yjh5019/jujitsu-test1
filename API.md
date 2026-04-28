# API — 엔드포인트 설계

## 인증
모든 API는 Supabase Auth JWT 검증 필수.
관장 전용 API는 role === 'owner' && gym_id 일치 검증.

---

## 회원 관리

### GET /api/members
- 관장 전용
- query: status, search
- return: members[]

### POST /api/members
- 관장 전용
- body: { name, phone, belt, payment_type, joined_at }
- action: members INSERT + 카카오 웰컴 메시지 발송

### PATCH /api/members/[id]
- 관장 전용
- body: 수정할 필드

### POST /api/members/[id]/promote
- 관장 전용
- body: { belt, degree }
- action: belt_history INSERT + 카카오 축하 메시지 자동 발송

---

## 결제

### GET /api/payments
- 관장 전용
- query: month, member_id, status
- return: payments[]

### POST /api/payments/card/issue-billing-key
- 회원용
- body: { authKey } (토스페이먼츠 빌링키 발급)
- action: billing_keys INSERT

### POST /api/payments/card/charge
- 내부/크론용
- body: { member_id, amount }
- action: 빌링키로 즉시 결제 + payments INSERT

### POST /api/payments/transfer/issue-virtual-account
- 회원용
- body: { member_id }
- action: 토스 가상계좌 발급 + payments INSERT (status: pending)

### POST /api/webhooks/toss
- 토스페이먼츠 웹훅 수신
- 가상계좌 입금 확인 → payments UPDATE (status: paid)
- 정기결제 결과 처리

---

## 알림

### POST /api/notifications/send
- 관장 전용 (수동 발송)
- body: { member_ids[], template, params }
- action: 카카오 알림톡 발송

---

## 크론 (자동화)

### POST /api/cron/payment-reminder
- 매일 오전 9시 실행
- CRON_SECRET 헤더 검증
- D-7, D-3, D-0, D+1, D+3 해당 회원 자동 알림 발송

### POST /api/cron/auto-billing
- 매일 오전 10시 실행
- 당일 만료 + 자동결제 등록 회원 자동 결제 처리

---

## 공지사항

### GET /api/notices
- 관장/회원 공통
- return: notices[]

### POST /api/notices
- 관장 전용
- body: { title, content, is_pinned }

### PATCH /api/notices/[id]
- 관장 전용

### DELETE /api/notices/[id]
- 관장 전용

---

## 수업 스케줄

### GET /api/schedules
- 관장/회원 공통
- return: schedules[]

### POST /api/schedules
- 관장 전용
- body: { title, day_of_week[], start_time, duration_min }

---

## 체험 신청

### POST /api/trial
- 공개 API (인증 불필요)
- body: { gym_slug, name, phone, message }
- action: trial_requests INSERT + 관장에게 카카오 알림

### GET /api/trial
- 관장 전용
- return: trial_requests[]

### PATCH /api/trial/[id]
- 관장 전용
- body: { status }