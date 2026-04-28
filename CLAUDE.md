# 주짓수 도장 관리 SaaS — Claude Code 컨텍스트

## 핵심 컨셉
**"관장도 회원도 돈 얘기 안 해도 되는 체육관"**
- 결제 만료 알림, 정기결제, 미납 처리 전부 자동화
- 관장은 대시보드에서 결과만 확인
- 회원은 D-day만 보면 됨

---

## 프로젝트 개요
- 서비스명: 미정
- 형태: 웹앱, 모바일 퍼스트 (390px 기준)
- 타겟: 주짓수 도장 → 이후 무술 도장 전체 확장
- 배포 전략: 지인 도장 무료 테스트 → 검증 후 영업/마케팅

---

## 기술 스택
- Frontend: Next.js 14 (App Router), TypeScript, Tailwind CSS
- Backend: Next.js API Routes
- DB: Supabase (PostgreSQL) + Row Level Security
- 인증: Supabase Auth (이메일/전화번호)
- 결제: 토스페이먼츠 (카드 정기결제 빌링키 + 가상계좌)
- 알림: 카카오 알림톡 API
- 배포: Vercel

---

## 아키텍처 원칙

### 멀티테넌트 (처음부터)
- 모든 테이블에 gym_id FK 필수
- Supabase RLS로 도장 간 데이터 완전 격리
- 단일 도장으로 테스트 후 그대로 확장 가능

### 자동화 우선
- 관장이 수동으로 하는 일은 최소화
- 모든 알림은 자동 발송 (수동 발송은 예외 상황 보조용)
- 결제 만료 → 알림 → 재결제 전 과정 자동

---

## 결제 구조
- 카드 정기결제: 월 18만원 (토스페이먼츠 빌링키 자동갱신)
- 가상계좌 이체: 월 16만원 (토스페이먼츠 가상계좌, 입금 자동 확인)
- 수수료: 카드는 PG 수수료 발생, 계좌이체는 없음
- 관장 수익 최적화: 카드 자동결제를 기본으로 권장

## 자동 알림 플로우
```
만료 D-7  → 카카오 알림톡 자동 발송 (회원)
만료 D-3  → 재발송 (회원)
만료 D-0  → 당일 알림 (회원)
만료 D+1  → 미납 처리 + 관장에게 알림
만료 D+3  → 재안내 자동 발송 (회원)
```

## 크론 스케줄
```
payment-reminder : 매일 오전 09:00 KST
auto-billing     : 매일 오전 10:00 KST
```

---

## 기능 범위 (MVP)

### 관장 기능
- 대시보드: 전체 회원 수, 당월 매출, 이번 주 만료 회원
- 결제 캘린더: 날짜별 만료 회원 점으로 표시 (당일 만료만)
- 회원 관리: 등록 / 수정 / 벨트 승급
- 가계부: 회원 수강료 수입만 (지출 관리는 추후)
- 공지사항: 작성 / 수정 / 삭제
- 수업 스케줄: 등록 / 수정
- 체험 신청 랜딩페이지: 도장별 고유 링크 제공
- 알림 수동 발송: 예외 상황 보조용

### 회원 기능
- 홈: D-day, 벨트 히스토리, 이번 주 수업, 공지사항
- 결제 현황: D-day 크게 표시, 자동결제 카드 등록/관리, 결제 내역
- 카카오 알림톡 수신 설정

### 자동화 (백그라운드)
- 결제 만료 알림 자동 발송 (D-7, D-3, D-0, D+1, D+3)
- 카드 정기결제 자동 처리
- 가상계좌 입금 자동 확인 및 기록
- 벨트 승급 시 카카오 축하 메시지 자동 발송

### 추후 추가 (V2)
- 대회 일정 관리 및 참가 신청
- 훈련 일지
- 월간/연간 매출 리포트 고도화
- 지출 관리 (도장 운영비)
- 다음 달 예상 매출 자동 계산
- 무술 도장 전체 확장 (복싱, 무에타이 등)

---

## 폴더 구조
```
middleware.ts         # 루트 레벨 — role 기반 라우팅 핵심 (반드시 여기)
app/
  (admin)/            # 관장 전용 라우트 (middleware에서 role=owner 검증)
    dashboard/
    members/
    calendar/
    payments/
    notices/
    schedule/
    settings/
  (member)/           # 회원 전용 라우트 (middleware에서 role=member 검증)
    home/
    payment/
    notices/
  (public)/           # 인증 불필요
    [gymSlug]/        # 체험 신청 랜딩페이지
    login/
  api/
    webhooks/
      toss/           # 토스페이먼츠 웹훅 (가상계좌 입금 확인, 결제 결과)
      kakao/          # 카카오 알림톡 콜백
    cron/
      payment-reminder/  # 만료 알림 자동 발송 (매일 09:00)
      billing/           # 정기결제 자동 처리 (매일 10:00)

lib/
  supabase/           # client.ts / server.ts / admin.ts 분리
  toss/               # 토스페이먼츠 API
  kakao/              # 카카오 알림톡 API

components/
  admin/              # 관장 전용 컴포넌트
  member/             # 회원 전용 컴포넌트
  ui/                 # 공용 UI 컴포넌트
```

---

## 코딩 컨벤션
- 컴포넌트: PascalCase, 파일명 kebab-case
- 서버 컴포넌트 기본, 클라이언트는 'use client' 명시
- API Route는 항상 gym_id 검증 후 처리
- 에러는 항상 사용자 친화적 메시지로 처리
- 환경변수는 .env.local, 절대 하드코딩 금지

## 환경변수 목록
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
TOSS_SECRET_KEY
TOSS_CLIENT_KEY
KAKAO_API_KEY
CRON_SECRET
NEXT_PUBLIC_APP_URL        # 크론 API 호출 base URL (예: https://yourdomain.com)
```

---

## 성능 & UX 원칙

### 인증
- Supabase Auth는 반드시 `@supabase/ssr` 패키지 사용
- middleware.ts에서 세션 쿠키 갱신 처리
- 클라이언트에서 직접 `auth.getSession()` 호출 금지

### 데이터 캐싱 전략
- 결제/회원 현황: `no-store` (항상 최신)
- 대시보드 통계: `revalidate 300` (5분)
- 스케줄/공지: `revalidate 3600` (1시간)

### 로딩 상태
- 모든 페이지에 `loading.tsx` 파일 필수
- 데이터 목록은 스켈레톤 UI 적용
- 버튼 액션 중 disabled + 로딩 스피너 표시

### 에러 처리
- 모든 페이지에 `error.tsx` 파일 필수
- API 에러는 구체적인 메시지로 처리
- 결제 실패 시 실패 사유 사용자에게 표시

### 모바일 UX
- 터치 타겟 최소 44px
- 버튼 active 상태 스타일 필수
- `next/font`로 폰트 최적화

---

## Claude Code 작업 규칙

### 작업 완료 기준
모든 기능 구현은 아래 조건을 **모두** 충족해야 완료로 간주한다:
1. `npm run build` 또는 개발 서버 실행 시 에러 없음
2. 구현한 주요 시나리오 직접 동작 확인
3. 엣지 케이스 처리 확인 (빈 값, 잘못된 입력, 권한 없는 접근 등)
4. 기존 기능 regression 없음

### 작업 방식
- 구현 → 실행 → 오류 확인 → 수정을 **스스로 반복**한다
- 중간에 사용자에게 확인 요청하지 않고 완성된 상태로 보고한다
- 오류 발생 시 근본 원인을 먼저 분석한 후 수정한다
- 수정 시 관련 파일 전체의 영향 범위를 함께 점검한다
- 같은 패턴의 버그가 다른 곳에도 있으면 같이 수정한다

### 보안 체크리스트 (API Route 작성 시 반드시 확인)
- [ ] gym_id 검증 포함 여부
- [ ] Supabase RLS 적용 대상 테이블 여부
- [ ] 인증되지 않은 접근 차단 여부
- [ ] 입력값 유효성 검사 포함 여부
- [ ] 크론 API는 CRON_SECRET 헤더 검증 여부

### 완료 보고 형식
작업 완료 시 아래 형식으로 보고한다:
```
✅ 구현 내용: [무엇을 만들었는지]
📁 수정 파일: [건드린 파일 목록]
🧪 테스트 결과: [어떤 케이스를 확인했는지]
⚠️  주의사항: [있다면 기록, 없으면 생략]
```