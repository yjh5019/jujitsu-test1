# 주짓수 SaaS — 상세 스펙

## 서비스 개요
- 컨셉: "관장도 회원도 돈 얘기 안 해도 되는 체육관"
- 형태: 웹앱, 모바일 퍼스트 (390px 기준)
- 타겟: 주짓수 도장 → 이후 무술 도장 전체 확장
- 배포: 지인 도장 무료 테스트 → 검증 후 영업/마케팅

---

## 결제 구조
| 방식 | 금액 | 비고 |
|------|------|------|
| 카드 정기결제 | 월 18만원 | 토스페이먼츠 빌링키 자동갱신, PG 수수료 발생 |
| 계좌이체 | 월 16만원 | 토스페이먼츠 가상계좌, 수수료 없음 |

카드 자동결제를 기본으로 권장 (관장 수익 최적화)

---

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
payment-reminder : 매일 09:00 KST  (app/api/cron/payment-reminder)
auto-billing     : 매일 10:00 KST  (app/api/cron/billing)
```

---

## 기능 범위 (MVP)

### 관장 기능
- 대시보드: 전체 회원 수, 당월 매출, 이번 주 만료 회원
- 결제 캘린더: 날짜별 만료 회원 점 표시
- 회원 관리: 등록 / 수정 / 벨트 승급
- 가계부: 회원 수강료 수입 (지출은 V2)
- 공지사항: 작성 / 수정 / 삭제
- 수업 스케줄: 등록 / 수정
- 체험 신청 관리: 도장별 고유 링크, 신청 목록
- 알림 수동 발송: 예외 상황 보조용

### 회원 기능
- 홈: D-day, 벨트 히스토리, 이번 주 수업, 공지사항
- 결제 현황: D-day, 자동결제 카드 등록/관리, 결제 내역
- 카카오 알림톡 수신 설정

### 자동화 (백그라운드)
- 결제 만료 알림 자동 발송
- 카드 정기결제 자동 처리
- 가상계좌 입금 자동 확인 및 기록
- 벨트 승급 시 카카오 축하 메시지

### V2 예정
- 대회 일정 관리 및 참가 신청
- 훈련 일지
- 월간/연간 매출 리포트 고도화
- 지출 관리 (도장 운영비)
- 다음 달 예상 매출 자동 계산
- 무술 도장 전체 확장 (복싱, 무에타이 등)

---

## 폴더 구조
```
proxy.ts              # 루트 — role 기반 라우팅
app/
  (admin)/            # role=owner
    dashboard/ calendar/ members/ payments/ notices/ schedule/ settings/
  (member)/           # role=member
    home/ payment/ notices/
  (public)/           # 인증 불필요
    [gymSlug]/        # 체험 신청 랜딩
    login/
  api/
    webhooks/toss/    # 가상계좌 입금, 결제 결과
    webhooks/kakao/   # 알림톡 콜백
    cron/payment-reminder/
    cron/billing/
lib/
  supabase/           # client.ts / server.ts / admin.ts
  toss/
  kakao/
components/
  admin/ member/ ui/
```

---

## 환경변수
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
TOSS_SECRET_KEY
TOSS_CLIENT_KEY          # NEXT_PUBLIC_ 아님 — 서버 전용
NEXT_PUBLIC_TOSS_CLIENT_KEY  # 브라우저 결제 위젯용
KAKAO_API_KEY
CRON_SECRET
NEXT_PUBLIC_APP_URL      # 크론 API 호출 base URL
```
