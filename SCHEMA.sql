-- =============================================
-- 주짓수 도장 관리 SaaS — Supabase Schema
-- =============================================

-- Extensions
create extension if not exists "uuid-ossp";

-- =============================================
-- 1. GYMS
-- =============================================
create table gyms (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  slug                  text unique not null,
  owner_id              uuid,
  phone                 text,
  address               text,
  monthly_fee_card      integer default 180000,
  monthly_fee_transfer  integer default 160000,
  kakao_channel_id      text,
  created_at            timestamptz default now()
);

-- =============================================
-- 2. USERS (Supabase Auth 연동)
-- =============================================
create table users (
  id          uuid primary key,  -- Supabase Auth UID
  gym_id      uuid references gyms(id),
  role        text check (role in ('owner', 'member')) not null,
  name        text not null,
  phone       text,
  email       text,
  created_at  timestamptz default now()
);

-- gyms.owner_id FK 연결
alter table gyms
  add constraint gyms_owner_id_fkey
  foreign key (owner_id) references users(id);

-- =============================================
-- 3. MEMBERS
-- =============================================
create table members (
  id            uuid primary key default gen_random_uuid(),
  gym_id        uuid references gyms(id) not null,
  user_id       uuid references users(id),
  name          text not null,
  phone         text not null,
  belt          text check (belt in ('white','blue','purple','brown','black')) default 'white',
  belt_degree   integer default 0,
  payment_type  text check (payment_type in ('card','transfer')) default 'card',
  status        text check (status in ('active','expired','paused')) default 'active',
  joined_at     date not null,
  memo          text,
  created_at    timestamptz default now()
);

-- =============================================
-- 4. BELT_HISTORY
-- =============================================
create table belt_history (
  id          uuid primary key default gen_random_uuid(),
  gym_id      uuid references gyms(id) not null,
  member_id   uuid references members(id) not null,
  belt        text not null,
  degree      integer default 0,
  promoted_at date not null,
  note        text,
  created_at  timestamptz default now()
);

-- =============================================
-- 5. PAYMENTS
-- =============================================
create table payments (
  id                      uuid primary key default gen_random_uuid(),
  gym_id                  uuid references gyms(id) not null,
  member_id               uuid references members(id) not null,
  amount                  integer not null,
  payment_type            text check (payment_type in ('card','transfer')) not null,
  status                  text check (status in ('paid','pending','failed','refunded')) default 'pending',
  paid_at                 timestamptz,
  expires_at              date not null,
  toss_payment_key        text,
  toss_order_id           text unique,
  virtual_account_number  text,
  created_at              timestamptz default now()
);

-- 만료일 인덱스 (크론 쿼리 최적화)
create index payments_expires_at_idx on payments(expires_at);
create index payments_member_id_idx on payments(member_id);

-- =============================================
-- 6. BILLING_KEYS
-- =============================================
create table billing_keys (
  id            uuid primary key default gen_random_uuid(),
  gym_id        uuid references gyms(id) not null,
  member_id     uuid references members(id) not null,
  billing_key   text not null,
  customer_key  text not null,
  card_company  text,
  card_number   text,
  is_active     boolean default true,
  created_at    timestamptz default now()
);

-- =============================================
-- 7. NOTICES
-- =============================================
create table notices (
  id          uuid primary key default gen_random_uuid(),
  gym_id      uuid references gyms(id) not null,
  title       text not null,
  content     text not null,
  is_pinned   boolean default false,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- =============================================
-- 8. SCHEDULES
-- =============================================
create table schedules (
  id            uuid primary key default gen_random_uuid(),
  gym_id        uuid references gyms(id) not null,
  title         text not null,
  day_of_week   integer[] not null,  -- [1,3,5] = 월수금 (1=월 ~ 7=일)
  start_time    time not null,
  duration_min  integer default 90,
  created_at    timestamptz default now()
);

-- =============================================
-- 9. TRIAL_REQUESTS
-- =============================================
create table trial_requests (
  id            uuid primary key default gen_random_uuid(),
  gym_id        uuid references gyms(id) not null,
  name          text not null,
  phone         text not null,
  message       text,
  status        text check (status in ('pending','contacted','registered','dropped')) default 'pending',
  requested_at  timestamptz default now()
);

-- =============================================
-- RLS 활성화
-- =============================================
alter table gyms           enable row level security;
alter table users          enable row level security;
alter table members        enable row level security;
alter table belt_history   enable row level security;
alter table payments       enable row level security;
alter table billing_keys   enable row level security;
alter table notices        enable row level security;
alter table schedules      enable row level security;
alter table trial_requests enable row level security;

-- =============================================
-- RLS 정책 — 관장 (owner)
-- =============================================

-- 관장: 자기 도장 데이터 전체 접근
create policy "owner_all_members" on members
  for all using (
    gym_id = (select gym_id from users where id = auth.uid() and role = 'owner')
  );

create policy "owner_all_payments" on payments
  for all using (
    gym_id = (select gym_id from users where id = auth.uid() and role = 'owner')
  );

create policy "owner_all_belt_history" on belt_history
  for all using (
    gym_id = (select gym_id from users where id = auth.uid() and role = 'owner')
  );

create policy "owner_all_billing_keys" on billing_keys
  for all using (
    gym_id = (select gym_id from users where id = auth.uid() and role = 'owner')
  );

create policy "owner_all_notices" on notices
  for all using (
    gym_id = (select gym_id from users where id = auth.uid() and role = 'owner')
  );

create policy "owner_all_schedules" on schedules
  for all using (
    gym_id = (select gym_id from users where id = auth.uid() and role = 'owner')
  );

create policy "owner_all_trial_requests" on trial_requests
  for all using (
    gym_id = (select gym_id from users where id = auth.uid() and role = 'owner')
  );

-- =============================================
-- RLS 정책 — 회원 (member)
-- =============================================

-- 회원: 자기 데이터만 읽기
create policy "member_own_payments" on payments
  for select using (
    member_id = (select id from members where user_id = auth.uid())
  );

create policy "member_own_belt_history" on belt_history
  for select using (
    member_id = (select id from members where user_id = auth.uid())
  );

create policy "member_own_billing_keys" on billing_keys
  for all using (
    member_id = (select id from members where user_id = auth.uid())
  );

-- 회원: 같은 도장 공지/스케줄 읽기
create policy "member_read_notices" on notices
  for select using (
    gym_id = (select gym_id from users where id = auth.uid())
  );

create policy "member_read_schedules" on schedules
  for select using (
    gym_id = (select gym_id from users where id = auth.uid())
  );

-- =============================================
-- RLS 정책 — 공개
-- =============================================

-- 누구나 체험 신청 가능
create policy "public_insert_trial" on trial_requests
  for insert with check (true);

-- 누구나 도장 정보 조회 (랜딩페이지용)
create policy "public_read_gyms" on gyms
  for select using (true);

create policy "public_read_schedules" on schedules
  for select using (true);