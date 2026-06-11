-- 추경 예산 변경요청 테이블
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 Run 하세요.

create table if not exists change_requests (
  id bigint generated always as identity primary key,
  item_id integer,                       -- 기존 항목 id (신규 요청이면 null)
  biz text not null,                     -- 세부사업
  sub text not null,                     -- 세부항목
  cost text,                             -- 원가통계비목
  detail text not null,                  -- 산출내역
  current_amount bigint not null default 0,  -- 요청 시점 예산현액
  request_type text not null check (request_type in ('increase', 'decrease', 'new')),
  amount bigint not null check (amount > 0), -- 증감액 (양수)
  reason text not null,                  -- 사유
  requester text not null,               -- 작성자
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_comment text,                    -- 관리자 검토 의견
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- 앱은 서버에서 service role 키로만 접근하므로 RLS를 켜고 정책은 만들지 않습니다.
-- (anon 키로는 아무도 접근 불가)
alter table change_requests enable row level security;
