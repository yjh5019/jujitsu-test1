-- =============================================
-- 테스트 시드 데이터
-- =============================================
-- 주의: auth.users는 Supabase 대시보드 또는 Admin API로 별도 생성 필요
-- 아래 UUID는 실제 Supabase Auth 사용자 ID로 교체해야 함
--
-- 사용 방법:
-- 1. Supabase 대시보드 > Authentication > Users 에서 테스트 계정 생성
-- 2. 생성된 UID를 아래 UUID 값으로 교체
-- 3. Supabase SQL Editor에서 이 파일 실행
-- =============================================

-- 테스트용 UUID (실제 auth 계정 생성 후 교체)
-- owner: aaaaaaaa-0000-0000-0000-000000000001
-- member1: bbbbbbbb-0000-0000-0000-000000000001
-- member2: bbbbbbbb-0000-0000-0000-000000000002
-- (member3~5는 user_id 없이 관장이 등록)

-- 1. 도장 생성
insert into gyms (id, name, slug, phone, address, monthly_fee_card, monthly_fee_transfer)
values (
  'cccccccc-0000-0000-0000-000000000001',
  '테스트 주짓수',
  'test-jiujitsu',
  '010-1234-5678',
  '서울시 강남구 테헤란로 123',
  180000,
  160000
) on conflict (id) do nothing;

-- 2. 관장 유저 (auth.users에 동일 ID 필요)
insert into users (id, gym_id, role, name, phone, email)
values (
  'aaaaaaaa-0000-0000-0000-000000000001',
  'cccccccc-0000-0000-0000-000000000001',
  'owner',
  '김관장',
  '010-1234-5678',
  'owner@test.com'
) on conflict (id) do nothing;

-- 도장 owner_id 연결
update gyms
set owner_id = 'aaaaaaaa-0000-0000-0000-000000000001'
where id = 'cccccccc-0000-0000-0000-000000000001';

-- 3. 회원 유저 (auth.users에 동일 ID 필요)
insert into users (id, gym_id, role, name, phone, email)
values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'member', '이흰띠', '010-1111-0001', 'member1@test.com'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001', 'member', '박파란띠', '010-1111-0002', 'member2@test.com')
on conflict (id) do nothing;

-- 4. 회원 5명 (벨트 각각 다르게)
insert into members (id, gym_id, user_id, name, phone, belt, belt_degree, payment_type, status, joined_at)
values
  -- 흰띠 (auth 계정 연동)
  ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001',
   'bbbbbbbb-0000-0000-0000-000000000001', '이흰띠', '01011110001', 'white', 0, 'card', 'active', '2024-01-15'),
  -- 파란띠 (auth 계정 연동)
  ('dddddddd-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001',
   'bbbbbbbb-0000-0000-0000-000000000002', '박파란띠', '01011110002', 'blue', 2, 'transfer', 'active', '2022-06-01'),
  -- 보라띠 (auth 없이 관장이 등록)
  ('dddddddd-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000001',
   null, '최보라띠', '01011110003', 'purple', 1, 'card', 'active', '2021-03-10'),
  -- 갈색띠
  ('dddddddd-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000001',
   null, '정갈색띠', '01011110004', 'brown', 0, 'card', 'active', '2019-09-20'),
  -- 검은띠 (만료 임박)
  ('dddddddd-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000001',
   null, '강검은띠', '01011110005', 'black', 1, 'card', 'active', '2015-04-05')
on conflict (id) do nothing;

-- 5. 벨트 히스토리
insert into belt_history (gym_id, member_id, belt, degree, promoted_at)
values
  -- 이흰띠: 흰띠
  ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000001', 'white', 0, '2024-01-15'),
  -- 박파란띠: 흰띠→파란띠
  ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000002', 'white', 0, '2022-06-01'),
  ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000002', 'blue',  1, '2023-02-15'),
  ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000002', 'blue',  2, '2024-08-20'),
  -- 최보라띠: 흰띠→파란띠→보라띠
  ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000003', 'white', 0, '2021-03-10'),
  ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000003', 'blue',  0, '2021-12-01'),
  ('cccccccc-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000003', 'purple',1, '2023-07-10')
on conflict do nothing;

-- 6. 결제 내역 (만료 임박 포함)
-- 기준일 기준으로 +3일, +7일, 오늘, -2일 만료인 결제 포함
-- 실제 사용 시 아래 날짜를 오늘 기준으로 조정하세요.
insert into payments (id, gym_id, member_id, amount, payment_type, status, paid_at, expires_at)
values
  -- 이흰띠: 정상 (D-7 임박)
  ('eeeeeeee-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001',
   'dddddddd-0000-0000-0000-000000000001', 180000, 'card', 'paid',
   now() - interval '23 days', (current_date + 7)::text),
  -- 박파란띠: 정상 (D-3 임박)
  ('eeeeeeee-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001',
   'dddddddd-0000-0000-0000-000000000002', 160000, 'transfer', 'paid',
   now() - interval '27 days', (current_date + 3)::text),
  -- 최보라띠: 당일 만료
  ('eeeeeeee-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000001',
   'dddddddd-0000-0000-0000-000000000003', 180000, 'card', 'paid',
   now() - interval '30 days', current_date::text),
  -- 정갈색띠: 만료 후 미납 (D+2)
  ('eeeeeeee-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000001',
   'dddddddd-0000-0000-0000-000000000004', 180000, 'card', 'paid',
   now() - interval '32 days', (current_date - 2)::text),
  -- 강검은띠: 2개월치 결제 내역
  ('eeeeeeee-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000001',
   'dddddddd-0000-0000-0000-000000000005', 180000, 'card', 'paid',
   now() - interval '60 days', (current_date - 30)::text),
  ('eeeeeeee-0000-0000-0000-000000000006', 'cccccccc-0000-0000-0000-000000000001',
   'dddddddd-0000-0000-0000-000000000005', 180000, 'card', 'paid',
   now() - interval '30 days', (current_date + 1)::text)
on conflict (id) do nothing;

-- 7. 공지사항
insert into notices (gym_id, title, content, is_pinned)
values
  ('cccccccc-0000-0000-0000-000000000001',
   '🎉 도장 개관 5주년 기념 이벤트',
   '안녕하세요! 테스트 주짓수가 개관 5주년을 맞이하여 특별 이벤트를 진행합니다. 이번 달 등록 시 1개월 추가 제공!', true),
  ('cccccccc-0000-0000-0000-000000000001',
   '6월 수업 스케줄 변경 안내',
   '6월 1일부터 토요일 오전 수업이 10:00 → 9:00으로 변경됩니다. 참고 부탁드립니다.', false),
  ('cccccccc-0000-0000-0000-000000000001',
   '도장 청소의 날 안내',
   '매월 마지막 주 토요일은 도장 청소의 날입니다. 오전 수업 후 30분간 함께 청소합니다.', false)
on conflict do nothing;

-- 8. 수업 스케줄
insert into schedules (gym_id, title, day_of_week, start_time, duration_min)
values
  ('cccccccc-0000-0000-0000-000000000001', '기본반', '{1,3,5}', '19:00', 90),
  ('cccccccc-0000-0000-0000-000000000001', '심화반', '{2,4}',   '20:30', 90),
  ('cccccccc-0000-0000-0000-000000000001', '오전반', '{6}',     '10:00', 60)
on conflict do nothing;

-- 9. 체험 신청 (테스트용)
insert into trial_requests (gym_id, name, phone, message, status)
values
  ('cccccccc-0000-0000-0000-000000000001', '홍길동', '01099998888', '주짓수에 관심이 있어서 체험해보고 싶습니다.', 'pending'),
  ('cccccccc-0000-0000-0000-000000000001', '김철수', '01077776666', null, 'contacted'),
  ('cccccccc-0000-0000-0000-000000000001', '이영희', '01055554444', '초보자도 괜찮을까요?', 'registered')
on conflict do nothing;
