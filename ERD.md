# ERD — 데이터베이스 설계

## 테이블 목록
1. gyms (도장)
2. users (사용자 — 관장 + 회원 통합)
3. members (회원 프로필)
4. belt_history (벨트 승급 이력)
5. payments (결제 내역)
6. billing_keys (정기결제 빌링키)
7. notices (공지사항)
8. schedules (수업 스케줄)
9. trial_requests (체험 신청)

---

## 테이블 상세

### gyms
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
name          text NOT NULL              -- 도장명
slug          text UNIQUE NOT NULL       -- URL용 (예: gangnam-jiujitsu)
owner_id      uuid REFERENCES users(id)
phone         text
address       text
monthly_fee_card    integer DEFAULT 180000   -- 카드결제 월 수강료
monthly_fee_transfer integer DEFAULT 160000  -- 계좌이체 월 수강료
kakao_channel_id    text                 -- 카카오 알림톡 채널
created_at    timestamptz DEFAULT now()
```

### users (Supabase Auth 연동)
```sql
id            uuid PRIMARY KEY           -- Supabase Auth UID
gym_id        uuid REFERENCES gyms(id)
role          text CHECK (role IN ('owner', 'member'))
name          text NOT NULL
phone         text
email         text
created_at    timestamptz DEFAULT now()
```

### members
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
gym_id        uuid REFERENCES gyms(id) NOT NULL
user_id       uuid REFERENCES users(id)
name          text NOT NULL
phone         text NOT NULL
belt          text CHECK (belt IN ('white','blue','purple','brown','black'))
belt_degree   integer DEFAULT 0          -- 블랙벨트 단수
payment_type  text CHECK (payment_type IN ('card','transfer'))
status        text CHECK (status IN ('active','expired','paused'))
joined_at     date NOT NULL
memo          text
created_at    timestamptz DEFAULT now()
```

### belt_history
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
gym_id        uuid REFERENCES gyms(id) NOT NULL
member_id     uuid REFERENCES members(id) NOT NULL
belt          text NOT NULL
degree        integer DEFAULT 0
promoted_at   date NOT NULL
note          text
created_at    timestamptz DEFAULT now()
```

### payments
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
gym_id        uuid REFERENCES gyms(id) NOT NULL
member_id     uuid REFERENCES members(id) NOT NULL
amount        integer NOT NULL
payment_type  text CHECK (payment_type IN ('card','transfer'))
status        text CHECK (status IN ('paid','pending','failed','refunded'))
paid_at       timestamptz
expires_at    date NOT NULL              -- 이 결제의 만료일
toss_payment_key text                   -- 토스페이먼츠 paymentKey
toss_order_id    text
virtual_account_number text            -- 가상계좌 번호
created_at    timestamptz DEFAULT now()
```

### billing_keys
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
gym_id        uuid REFERENCES gyms(id) NOT NULL
member_id     uuid REFERENCES members(id) NOT NULL
billing_key   text NOT NULL              -- 토스페이먼츠 빌링키
card_company  text
card_number   text                       -- 마스킹된 카드번호
is_active     boolean DEFAULT true
created_at    timestamptz DEFAULT now()
```

### notices
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
gym_id        uuid REFERENCES gyms(id) NOT NULL
title         text NOT NULL
content       text NOT NULL
is_pinned     boolean DEFAULT false
created_at    timestamptz DEFAULT now()
updated_at    timestamptz DEFAULT now()
```

### schedules
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
gym_id        uuid REFERENCES gyms(id) NOT NULL
title         text NOT NULL              -- 수업명 (예: 기본기 클래스)
day_of_week   integer[]                  -- [1,3,5] = 월수금
start_time    time NOT NULL
duration_min  integer DEFAULT 90
created_at    timestamptz DEFAULT now()
```

### trial_requests
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
gym_id        uuid REFERENCES gyms(id) NOT NULL
name          text NOT NULL
phone         text NOT NULL
message       text
status        text CHECK (status IN ('pending','contacted','registered','dropped'))
requested_at  timestamptz DEFAULT now()
```

---

## 관계 요약
```
gyms
 ├── users (1:N) — 관장 1명 + 회원 N명
 ├── members (1:N)
 │    ├── belt_history (1:N)
 │    ├── payments (1:N)
 │    └── billing_keys (1:N)
 ├── notices (1:N)
 ├── schedules (1:N)
 └── trial_requests (1:N)
```

## RLS 정책 원칙
- owner: 자기 gym_id에 해당하는 모든 데이터 읽기/쓰기
- member: 자기 member_id에 해당하는 데이터만 읽기
- public: trial_requests INSERT만 허용 (체험 신청)