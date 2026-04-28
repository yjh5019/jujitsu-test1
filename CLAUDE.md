# 주짓수 SaaS — Claude Code 규칙

> 상세 기획(기능 범위, 결제 구조, 알림 플로우)은 [docs/SPEC.md](docs/SPEC.md) 참조

## 기술 스택
Next.js 14 App Router · TypeScript · Tailwind CSS · Supabase (PostgreSQL + RLS) · Supabase Auth (`@supabase/ssr`) · 토스페이먼츠 · 카카오 알림톡 · Vercel

## 아키텍처 원칙
- **멀티테넌트**: 모든 테이블에 `gym_id` FK 필수. RLS로 도장 간 격리
- **인증**: `@supabase/ssr` 전용. 클라이언트에서 `auth.getSession()` 직접 호출 금지
- **서버 클라이언트 분리**: `lib/supabase/server.ts` (auth routes) / `admin.ts` (cron·webhook·public API)
- **라우팅**: `proxy.ts` (루트)에서 role 기반 분기 — owner→`/admin/*`, member→`/member/*`

## 코딩 컨벤션
- 서버 컴포넌트 기본, 클라이언트는 `'use client'` 명시
- API Route마다 반드시 `gym_id` 검증 후 처리
- 환경변수는 `.env.local`, 절대 하드코딩 금지
- 에러는 항상 사용자 친화적 메시지로 처리

## 캐싱 전략
- 결제·회원 현황: `no-store` | 대시보드 통계: `revalidate 300` | 스케줄·공지: `revalidate 3600`

## 모바일 UX 필수
- 터치 타겟 최소 44px · 버튼 `active:` 스타일 필수
- 모든 페이지에 `loading.tsx` + `error.tsx` 파일 필수
- 데이터 목록은 스켈레톤 UI 적용

## API Route 보안 체크리스트
- [ ] gym_id 검증
- [ ] Supabase RLS 적용 여부 확인
- [ ] 미인증 접근 차단
- [ ] 입력값 유효성 검사
- [ ] 크론 API는 `CRON_SECRET` 헤더 검증

## 작업 규칙
- 구현 → 실행 → 오류 확인 → 수정을 **스스로 반복**
- 중간에 사용자에게 확인 요청하지 않고 완성된 상태로 보고
- 동일 패턴 버그는 다른 파일에서도 함께 수정

### 완료 기준
1. `npx tsc --noEmit` 에러 없음
2. 주요 시나리오 직접 동작 확인
3. 엣지 케이스 처리 확인 (빈 값, 잘못된 입력, 권한 없는 접근)
4. 기존 기능 regression 없음

### 완료 보고 형식
```
✅ 구현 내용:
📁 수정 파일:
🧪 테스트 결과:
⚠️  주의사항: (있을 때만)
```
