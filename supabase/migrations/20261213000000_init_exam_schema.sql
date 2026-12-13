-- =============================================================================
--  Ôn thi nội bộ lớp — schema khởi tạo
--  5 bảng: class_whitelist, subjects, questions, exam_attempts, question_reports
--
--  Nguyên tắc bảo mật
--  -----------------
--  * Mọi bảng đều bật RLS và bị THU HỒI toàn bộ quyền mặc định mà Supabase cấp
--    cho `anon` / `authenticated`; sau đó chỉ cấp lại đúng quyền cần thiết.
--  * class_whitelist  : không GRANT, không POLICY → client (anon/authenticated)
--                       không thể đọc/ghi bằng bất kỳ cách nào. Chỉ server
--                       (service_role) truy cập khi kích hoạt tài khoản.
--  * questions        : GRANT SELECT theo CỘT, loại trừ `answer_key` và
--                       `solution`. Sinh viên chỉ đọc được câu hỏi nằm trong
--                       chính bài thi của mình. Đáp án/lời giải chỉ được server
--                       đọc bằng service_role sau khi bài đã nộp.
--  * exam_attempts    : sinh viên chỉ đọc bài của mình và chỉ được UPDATE cột
--                       `answers` khi bài còn `in_progress` và chưa hết giờ.
--                       Tạo bài / chấm điểm do server thực hiện.
--  * question_reports : sinh viên chỉ tạo báo lỗi cho câu hỏi nằm trong bài thi
--                       của mình và chỉ đọc báo lỗi của chính mình.
--  * Hàm kiểm tra thành viên lớp nằm trong schema `private` (không được API
--    expose).
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- -----------------------------------------------------------------------------
-- Tiện ích
-- -----------------------------------------------------------------------------

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =============================================================================
-- 1. class_whitelist — danh sách sinh viên được phép kích hoạt tài khoản
-- =============================================================================

create table public.class_whitelist (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique
                  check (email = lower(btrim(email)) and email like '_%@_%'),
  student_id    text not null unique
                  check (student_id = upper(btrim(student_id)) and student_id ~ '^[A-Z0-9]{4,20}$'),
  full_name     text not null default '',
  is_activated  boolean not null default false,
  activated_at  timestamptz,
  auth_user_id  uuid unique references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  constraint class_whitelist_activation_consistent
    check (is_activated or (activated_at is null and auth_user_id is null))
);

comment on table public.class_whitelist is
  'Danh sách lớp. KHÔNG expose ra client: RLS bật, không có policy, không có grant cho anon/authenticated.';

-- Khi tài khoản Auth bị xóa (auth_user_id → NULL), mở khóa để sinh viên kích hoạt lại.
create or replace function private.reset_activation_on_unlink()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.auth_user_id is not null and new.auth_user_id is null then
    new.is_activated := false;
    new.activated_at := null;
  end if;
  return new;
end;
$$;

create trigger class_whitelist_reset_activation
  before update on public.class_whitelist
  for each row execute function private.reset_activation_on_unlink();

-- Thành viên lớp = tài khoản đã kích hoạt và còn nằm trong whitelist.
create or replace function private.is_class_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.class_whitelist w
    where w.auth_user_id = (select auth.uid())
      and w.is_activated
  );
$$;

revoke all on function private.is_class_member() from public, anon;
grant execute on function private.is_class_member() to authenticated;

-- =============================================================================
-- 2. subjects — môn học (data-driven, dùng cho /subjects/[slug])
-- =============================================================================

create table public.subjects (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name         text not null check (char_length(name) between 1 and 200),
  semester     smallint not null check (semester between 1 and 7),
  description  text not null default '',
  credits      smallint check (credits between 0 and 20),
  status       text not null default 'coming_soon' check (status in ('active', 'coming_soon')),
  -- Cấu trúc đề: { durationMinutes, parts: [{ key, title, type, count, scoring }] }
  exam_config  jsonb check (exam_config is null or jsonb_typeof(exam_config) = 'object'),
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint subjects_active_has_config check (status <> 'active' or exam_config is not null)
);

create index subjects_semester_idx on public.subjects (semester, sort_order);

create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 3. questions — ngân hàng câu hỏi theo chuẩn UnifiedQuestion
--    content    : phần public  { stem, options | statements | spec }
--    answer_key : phần bí mật  { correct } | { subtype, value, ... }
-- =============================================================================

create table public.questions (
  id                    uuid primary key default gen_random_uuid(),
  subject_id            uuid not null references public.subjects (id) on delete cascade,
  type                  text not null check (type in ('mcq', 'true_false', 'short_answer')),
  short_answer_subtype  text generated always as (
                          case when type = 'short_answer' then content #>> '{spec,subtype}' end
                        ) stored,
  content               jsonb not null,
  answer_key            jsonb not null,
  solution              text not null default '',
  topic                 text,
  difficulty            smallint check (difficulty between 1 and 3),
  tags                  text[] not null default '{}',
  is_published          boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint questions_content_shape check (
    jsonb_typeof(content) = 'object'
    and jsonb_typeof(answer_key) = 'object'
    and jsonb_typeof(content -> 'stem') = 'string'
    and case type
      when 'mcq' then
        (content -> 'options') ?& array['A', 'B', 'C', 'D']
        and answer_key ->> 'correct' in ('A', 'B', 'C', 'D')
      when 'true_false' then
        (content -> 'statements') ?& array['a', 'b', 'c', 'd']
        and (answer_key -> 'correct') ?& array['a', 'b', 'c', 'd']
      when 'short_answer' then
        content #>> '{spec,subtype}' in ('scalar', 'matrix', 'vector', 'condition', 'parametric')
        and answer_key ->> 'subtype' = content #>> '{spec,subtype}'
      else false
    end
  )
);

comment on column public.questions.answer_key is
  'BÍ MẬT — không cấp quyền SELECT cho anon/authenticated. Chỉ service_role đọc khi chấm/xem lại.';
comment on column public.questions.solution is
  'Lời giải chi tiết — chỉ trả về qua server sau khi bài thi đã nộp.';

create index questions_subject_type_idx on public.questions (subject_id, type) where is_published;

create trigger questions_set_updated_at
  before update on public.questions
  for each row execute function private.set_updated_at();

-- =============================================================================
-- 4. exam_attempts — lượt làm bài
-- =============================================================================

create table public.exam_attempts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  subject_id    uuid not null references public.subjects (id) on delete restrict,
  status        text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  -- Snapshot các Phần lúc bắt đầu: [{ key, title, type, scoring, questionIds }]
  sections      jsonb not null check (jsonb_typeof(sections) = 'array'),
  -- Danh sách phẳng, dùng cho RLS của questions / question_reports
  question_ids  uuid[] not null check (cardinality(question_ids) between 1 and 200),
  answers       jsonb not null default '{}'::jsonb
                  check (jsonb_typeof(answers) = 'object' and octet_length(answers::text) <= 65536),
  started_at    timestamptz not null default now(),
  expires_at    timestamptz not null,
  submitted_at  timestamptz,
  score         numeric(6, 2),
  max_score     numeric(6, 2),
  result        jsonb,
  constraint exam_attempts_time_window check (expires_at > started_at),
  constraint exam_attempts_submitted_consistent check (
    (status = 'submitted') = (submitted_at is not null)
  )
);

create index exam_attempts_user_subject_idx
  on public.exam_attempts (user_id, subject_id, started_at desc);
create index exam_attempts_question_ids_idx
  on public.exam_attempts using gin (question_ids);

-- =============================================================================
-- 5. question_reports — báo lỗi câu hỏi
-- =============================================================================

create table public.question_reports (
  id           uuid primary key default gen_random_uuid(),
  question_id  uuid not null references public.questions (id) on delete cascade,
  attempt_id   uuid references public.exam_attempts (id) on delete set null,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason       text not null
                 check (reason in ('wrong_answer', 'wrong_statement', 'typo', 'latex', 'unclear', 'other')),
  message      text not null default '' check (char_length(message) <= 2000),
  status       text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  admin_note   text,
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz
);

create index question_reports_question_idx on public.question_reports (question_id, status);
-- Mỗi sinh viên chỉ có tối đa 1 báo lỗi đang mở cho mỗi câu hỏi (chống spam).
create unique index question_reports_one_open_per_user
  on public.question_reports (user_id, question_id)
  where status in ('open', 'reviewing');

-- =============================================================================
-- RLS + GRANT
-- =============================================================================

alter table public.class_whitelist  enable row level security;
alter table public.subjects         enable row level security;
alter table public.questions        enable row level security;
alter table public.exam_attempts    enable row level security;
alter table public.question_reports enable row level security;

-- Supabase mặc định GRANT ALL cho anon/authenticated trên schema public → thu hồi hết.
revoke all on table
  public.class_whitelist,
  public.subjects,
  public.questions,
  public.exam_attempts,
  public.question_reports
from anon, authenticated;

-- ---- class_whitelist: KHÔNG grant, KHÔNG policy (deny-all với client) -------

-- ---- subjects ----------------------------------------------------------------
grant select on public.subjects to authenticated;

create policy "subjects: thành viên lớp được xem"
  on public.subjects for select
  to authenticated
  using ((select private.is_class_member()));

-- ---- questions: chỉ các cột public, chỉ câu nằm trong bài thi của mình -------
grant select (
  id, subject_id, type, short_answer_subtype, content,
  topic, difficulty, tags, is_published, created_at, updated_at
) on public.questions to authenticated;

create policy "questions: chỉ xem câu trong bài thi của mình"
  on public.questions for select
  to authenticated
  using (
    is_published
    and (select private.is_class_member())
    and exists (
      select 1
      from public.exam_attempts a
      where a.user_id = (select auth.uid())
        and a.question_ids @> array[questions.id]
    )
  );

-- ---- exam_attempts -------------------------------------------------------------
grant select on public.exam_attempts to authenticated;
grant update (answers) on public.exam_attempts to authenticated;

create policy "exam_attempts: xem bài của mình"
  on public.exam_attempts for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "exam_attempts: lưu đáp án khi còn giờ"
  on public.exam_attempts for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and status = 'in_progress'
    and now() <= expires_at + interval '30 seconds'
    and (select private.is_class_member())
  )
  with check (
    user_id = (select auth.uid())
    and status = 'in_progress'
  );

-- ---- question_reports ----------------------------------------------------------
grant select (id, question_id, attempt_id, reason, message, status, created_at, resolved_at)
  on public.question_reports to authenticated;
grant insert (question_id, attempt_id, reason, message)
  on public.question_reports to authenticated;

create policy "question_reports: xem báo lỗi của mình"
  on public.question_reports for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "question_reports: báo lỗi câu trong bài thi của mình"
  on public.question_reports for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'open'
    and (select private.is_class_member())
    and exists (
      select 1
      from public.exam_attempts a
      where a.user_id = (select auth.uid())
        and a.question_ids @> array[question_reports.question_id]
        and (question_reports.attempt_id is null or a.id = question_reports.attempt_id)
    )
  );
