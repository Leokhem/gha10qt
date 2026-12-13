-- =============================================================================
-- Engine tự sinh câu hỏi
--   1. subjects.engine_type        — nguồn câu hỏi của môn: bank | generator | hybrid
--   2. exam_attempts snapshot      — đề do generator sinh được chụp lại theo lượt thi:
--        question_snapshot  (public: đề + phương án)      → authenticated ĐƯỢC đọc
--        answer_snapshot    (đáp án + lời giải)          → authenticated KHÔNG được đọc
--      (giống questions.answer_key / questions.solution: thu hồi ở tầng column grant)
--   3. question_reports            — cho phép báo lỗi câu sinh tự động (không có trong
--                                    bảng questions) bằng generated_question_id.
-- =============================================================================

-- =============================================================================
-- 1. subjects.engine_type
-- =============================================================================

alter table public.subjects
  add column engine_type text not null default 'bank'
    check (engine_type in ('bank', 'generator', 'hybrid'));

comment on column public.subjects.engine_type is
  'bank: bốc từ ngân hàng questions; generator: server tự sinh toàn bộ đề; hybrid: sinh theo ma trận, thiếu thì bù từ ngân hàng.';

-- =============================================================================
-- 2. exam_attempts: snapshot đề sinh tự động
-- =============================================================================

alter table public.exam_attempts
  -- [{ id, type, content, topic, difficulty, tags, generator }] — cùng dạng cột questions.content
  add column question_snapshot jsonb
    check (
      question_snapshot is null or (
        jsonb_typeof(question_snapshot) = 'array'
        and jsonb_array_length(question_snapshot) between 1 and 200
        and octet_length(question_snapshot::text) <= 1048576
      )
    ),
  -- { "<question id>": { answer_key, solution } } — CHỈ service_role đọc
  add column answer_snapshot jsonb
    check (
      answer_snapshot is null or (
        jsonb_typeof(answer_snapshot) = 'object'
        and octet_length(answer_snapshot::text) <= 1048576
      )
    ),
  add constraint exam_attempts_snapshot_pair
    check ((question_snapshot is null) = (answer_snapshot is null));

comment on column public.exam_attempts.answer_snapshot is
  'Đáp án + lời giải của câu do generator sinh. Không cấp SELECT cho authenticated: chỉ đọc bằng service_role khi chấm / xem lại sau khi nộp.';

-- Trước đây authenticated có SELECT trên toàn bảng → thu hồi rồi cấp lại TỪNG CỘT,
-- loại trừ answer_snapshot. Policy RLS "exam_attempts: xem bài của mình" giữ nguyên
-- (lọc hàng), column grant lọc cột: kể cả chủ bài cũng không đọc được answer_snapshot.
revoke select on public.exam_attempts from authenticated;
grant select (
  id, user_id, subject_id, status, sections, question_ids, answers,
  started_at, expires_at, submitted_at, score, max_score, result,
  question_snapshot
) on public.exam_attempts to authenticated;
-- Quyền UPDATE vẫn chỉ có cột answers (từ migration khởi tạo) — snapshot không sửa được từ client.

-- =============================================================================
-- 3. question_reports: báo lỗi câu sinh tự động
-- =============================================================================

alter table public.question_reports
  alter column question_id drop not null,
  add column generated_question_id uuid,
  add column generator_id text check (generator_id is null or generator_id ~ '^[a-z0-9.-]{1,40}$'),
  -- Mỗi báo lỗi trỏ tới đúng MỘT câu: câu ngân hàng hoặc câu sinh tự động.
  add constraint question_reports_one_target
    check (num_nonnulls(question_id, generated_question_id) = 1);

drop index public.question_reports_one_open_per_user;
create unique index question_reports_one_open_per_user
  on public.question_reports (user_id, coalesce(question_id, generated_question_id))
  where status in ('open', 'reviewing');

create index question_reports_generator_idx
  on public.question_reports (generator_id, status)
  where generated_question_id is not null;

grant select (generated_question_id, generator_id) on public.question_reports to authenticated;
grant insert (generated_question_id, generator_id) on public.question_reports to authenticated;

drop policy "question_reports: báo lỗi câu trong bài thi của mình" on public.question_reports;

create policy "question_reports: báo lỗi câu trong bài thi của mình"
  on public.question_reports for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'open'
    and (select private.is_class_member())
    and (
      -- Câu trong ngân hàng: phải nằm trong một bài thi của chính mình.
      (
        question_id is not null
        and exists (
          select 1
          from public.exam_attempts a
          where a.user_id = (select auth.uid())
            and a.question_ids @> array[question_reports.question_id]
            and (question_reports.attempt_id is null or a.id = question_reports.attempt_id)
        )
      )
      or
      -- Câu sinh tự động: phải nằm trong snapshot của đúng lượt thi attempt_id
      -- của mình, và generator_id phải khớp với snapshot (không khai man được).
      (
        generated_question_id is not null
        and attempt_id is not null
        and exists (
          select 1
          from public.exam_attempts a
          cross join lateral jsonb_array_elements(a.question_snapshot) as e(item)
          where a.id = question_reports.attempt_id
            and a.user_id = (select auth.uid())
            and a.question_ids @> array[question_reports.generated_question_id]
            and e.item ->> 'id' = question_reports.generated_question_id::text
            and (e.item ->> 'generator') is not distinct from question_reports.generator_id
        )
      )
    )
  );
