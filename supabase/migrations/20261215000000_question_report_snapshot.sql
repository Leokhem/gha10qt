-- =============================================================================
-- Báo lỗi câu hỏi: chụp lại toàn bộ câu hỏi + trạng thái xử lý 'pending'
--
--   1. question_reports.question_snapshot (jsonb)
--        Câu sinh tự động không có trong bảng questions (question_id = NULL,
--        chỉ có generated_question_id) → admin không tra lại được đề. Server
--        (service_role) ghi kèm mỗi báo lỗi: môn, chương, mã generator, đề bài,
--        các phương án, đáp án đúng của hệ thống và đáp án sinh viên đã chọn.
--        Cột này chứa ĐÁP ÁN ĐÚNG → KHÔNG cấp SELECT/INSERT cho authenticated
--        (sinh viên báo lỗi giữa giờ thi không được đọc ngược ra đáp án).
--
--   2. question_reports.status: 'open' → 'pending' (mặc định 'pending').
--        Giá trị hợp lệ: pending | reviewing | resolved | rejected.
--        Unique index chống spam + policy INSERT được tạo lại theo giá trị mới.
--
--   3. View public.question_reports_readable — bản "phẳng" dễ đọc trên
--        Supabase Table Editor (chỉ role postgres / service_role đọc được).
-- =============================================================================

-- =============================================================================
-- 1. question_snapshot
-- =============================================================================

alter table public.question_reports
  add column question_snapshot jsonb
    check (
      question_snapshot is null or (
        jsonb_typeof(question_snapshot) = 'object'
        and octet_length(question_snapshot::text) <= 65536
      )
    );

comment on column public.question_reports.question_snapshot is
  'Ảnh chụp câu hỏi lúc báo lỗi (môn, chương, generator, đề, phương án, đáp án đúng, đáp án sinh viên). Chỉ service_role ghi/đọc.';

-- =============================================================================
-- 2. status: open → pending
-- =============================================================================

-- Gỡ ràng buộc + index + policy đang tham chiếu giá trị 'open' trước khi đổi dữ liệu.
alter table public.question_reports drop constraint if exists question_reports_status_check;
drop index if exists public.question_reports_one_open_per_user;
drop policy if exists "question_reports: báo lỗi câu trong bài thi của mình" on public.question_reports;

update public.question_reports set status = 'pending' where status = 'open';

alter table public.question_reports
  alter column status set default 'pending',
  add constraint question_reports_status_check
    check (status in ('pending', 'reviewing', 'resolved', 'rejected'));

-- Mỗi sinh viên chỉ có tối đa 1 báo lỗi chưa xử lý cho mỗi câu hỏi (chống spam).
create unique index question_reports_one_open_per_user
  on public.question_reports (user_id, coalesce(question_id, generated_question_id))
  where status in ('pending', 'reviewing');

-- Trang /admin/reports: danh sách mới nhất, lọc theo trạng thái.
create index question_reports_status_created_idx
  on public.question_reports (status, created_at desc);

-- Policy INSERT giữ nguyên logic của migration generator_engine, chỉ đổi 'open' → 'pending'.
create policy "question_reports: báo lỗi câu trong bài thi của mình"
  on public.question_reports for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and (select private.is_class_member())
    and (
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

-- =============================================================================
-- 3. View dễ đọc cho Table Editor
-- =============================================================================

create view public.question_reports_readable
with (security_invoker = true) as
select
  r.id,
  r.created_at,
  r.status,
  r.reason,
  r.message                                              as student_note,
  w.full_name                                            as reporter_name,
  w.student_id                                           as reporter_student_id,
  w.email                                                as reporter_email,
  r.question_snapshot -> 'subject' ->> 'name'            as subject,
  r.question_snapshot -> 'chapter' ->> 'label'           as chapter,
  coalesce(r.generator_id, r.question_snapshot ->> 'generatorId') as generator_id,
  r.question_snapshot ->> 'stem'                         as stem,
  r.question_snapshot -> 'correctAnswer' ->> 'text'      as correct_answer,
  r.question_snapshot -> 'studentAnswer' ->> 'text'      as student_answer,
  coalesce(r.question_id, r.generated_question_id)       as question_uuid,
  r.attempt_id,
  r.resolved_at,
  r.admin_note
from public.question_reports r
left join public.class_whitelist w on w.auth_user_id = r.user_id;

comment on view public.question_reports_readable is
  'Báo lỗi câu hỏi dạng phẳng để đọc trên Table Editor. Không cấp quyền cho anon/authenticated.';

revoke all on public.question_reports_readable from anon, authenticated;
grant select on public.question_reports_readable to service_role;
