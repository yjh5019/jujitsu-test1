# 주짓수 도장 관리 SaaS

주짓수 도장을 위한 회원 관리, 결제 자동화, 공지 / 스케줄 관리 웹앱.  
모바일 퍼스트 (390px), Next.js 14 App Router 기반.

---

## 기술 스택

| 분류 | 기술 |
|------|------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend | Next.js API Routes |
| DB | Supabase (PostgreSQL + RLS) |
| 인증 | Supabase Auth (`@supabase/ssr`) |
| 결제 | 토스페이먼츠 (빌링키 / 가상계좌) |
| 알림 | 카카오 알림톡 |
| 배포 | Vercel |

---

## 로컬 개발 환경 설정

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경변수 설정

`.env.local` 파일을 생성하고 아래 값을 채웁니다.

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# 토스페이먼츠
TOSS_SECRET_KEY=test_sk_...
NEXT_PUBLIC_TOSS_CLIENT_KEY=test_ck_...

# 카카오 알림톡
KAKAO_API_KEY=your_kakao_api_key

# 크론 보안
CRON_SECRET=your_random_secret_string

# 앱 기본 URL (Vercel 배포 후 업데이트)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. 개발 서버 실행

```bash
npm run dev
```

`http://localhost:3000` 에서 확인합니다.

---

## Supabase 초기 설정

### 1. 프로젝트 생성

[Supabase 대시보드](https://supabase.com/dashboard)에서 새 프로젝트를 생성합니다.

### 2. 스키마 적용

Supabase SQL Editor에서 아래 파일을 순서대로 실행합니다.

```
supabase/migrations/001_initial.sql
```

### 3. 테스트 데이터 삽입 (선택)

```
supabase/seed.sql
```

> **주의**: seed.sql 실행 전, Supabase Authentication > Users 에서 테스트 계정을 먼저 생성하고 UUID를 파일 내 플레이스홀더와 교체해야 합니다.

### 4. 필수 Supabase 설정

- **Authentication > URL Configuration**: Site URL을 배포 URL로 설정
- **Authentication > Providers**: 이메일/전화번호 인증 활성화

---

## Vercel 배포

### 1. Vercel 프로젝트 연결

```bash
npx vercel
```

또는 [Vercel 대시보드](https://vercel.com)에서 GitHub 레포지토리 import.

### 2. 환경변수 설정

Vercel 대시보드 > Settings > Environment Variables 에서 `.env.local`의 모든 변수를 추가합니다.

`CRON_SECRET`은 Vercel이 크론 호출 시 `Authorization: Bearer <CRON_SECRET>` 헤더로 자동 포함합니다.

### 3. 크론 스케줄 확인

`vercel.json`에 설정된 크론 작업:

| 경로 | 스케줄 (UTC) | KST |
|------|-------------|-----|
| `/api/cron/payment-reminder` | 매일 00:00 | 09:00 |
| `/api/cron/billing` | 매일 01:00 | 10:00 |

### 4. 배포

```bash
npx vercel --prod
```

---

## 프로젝트 구조

```
app/
  admin/          # 관장 전용 (/admin/*)
    dashboard/    # 대시보드
    members/      # 회원 관리
    calendar/     # 결제 캘린더
    payments/     # 결제 관리
    notices/      # 공지사항
    schedule/     # 수업 스케줄
    settings/     # 도장 설정 + 체험 신청 관리
  member/         # 회원 전용 (/member/*)
    home/         # 홈 (D-day, 벨트, 스케줄)
    payment/      # 결제 현황
    notices/      # 공지사항
  (public)/       # 인증 불필요
    [gymSlug]/    # 체험 신청 랜딩페이지
    login/        # 로그인
  api/            # API Routes
    cron/         # 자동화 크론
    webhooks/     # 토스 / 카카오 웹훅
    ...
lib/
  supabase/       # client / server / admin
  toss/           # 토스페이먼츠 API
  kakao/          # 카카오 알림톡
components/
  admin/          # 관장 전용 컴포넌트
  member/         # 회원 전용 컴포넌트
supabase/
  migrations/     # DB 스키마 마이그레이션
  seed.sql        # 테스트 데이터
```

---

## 주요 기능

- **회원 관리**: 등록, 수정, 벨트 승급 이력
- **결제 자동화**: 카드 빌링키 정기결제, 가상계좌 이체
- **만료 알림**: D-7, D-3, D-0, D+1, D+3 카카오 알림톡 자동 발송
- **체험 신청**: 도장별 고유 랜딩페이지, 신청 상태 관리
- **공지사항 / 스케줄**: 관장 작성, 회원 조회
