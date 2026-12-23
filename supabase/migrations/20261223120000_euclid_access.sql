-- =============================================================================
-- Đại số tuyến tính 4–4–2 và quyền Không gian Euclid theo tài khoản
--   1. class_whitelist.include_euclid — chỉ admin / service_role bật được
--   2. question_reports               — lưu đủ thông tin để dựng lại câu bị báo lỗi
--   3. subjects.exam_config           — barem ĐSTT: 0,5đ/câu Phần I và Phần III
--
-- Dự án không có bảng `profiles`: `class_whitelist` là bảng tài khoản (email, MSSV,
-- auth_user_id) nên cờ nằm ở đây.
-- =============================================================================

begin;

-- =============================================================================
-- 1. Quyền Không gian Euclid
-- =============================================================================

alter table public.class_whitelist
  add column if not exists include_euclid boolean not null default false;

comment on column public.class_whitelist.include_euclid is
  'true: được luyện Không gian Euclid (chương trình Tự động hóa). Chỉ sửa bằng SQL Editor / service_role.';

-- class_whitelist bật RLS và KHÔNG có policy, KHÔNG grant cho client → sinh viên không
-- đọc / sửa được hàng nào, kể cả hàng của mình. Nhắc lại ở đây để chắc chắn vẫn đúng.
alter table public.class_whitelist enable row level security;
revoke all on table public.class_whitelist from public, anon, authenticated;

-- Tự kiểm tra: nếu ai đó từng cấp quyền hay thêm policy thì dừng, hoàn tác toàn bộ.
do $$
begin
  if has_any_column_privilege('authenticated', 'public.class_whitelist', 'select, insert, update')
     or has_any_column_privilege('anon', 'public.class_whitelist', 'select, insert, update') then
    raise exception 'class_whitelist vẫn còn quyền theo cột cho anon/authenticated — thu hồi trước khi thêm include_euclid';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'class_whitelist') then
    raise exception 'class_whitelist đang có policy RLS — xóa policy trước khi thêm include_euclid';
  end if;
end;
$$;

-- =============================================================================
-- 2. Báo lỗi câu hỏi: { templateId, seed, difficulty, part, isEuclid, question_snapshot }
-- =============================================================================

-- templateId có dấu "_" (ví dụ p1_matrix_power) mà ràng buộc cũ không cho phép.
alter table public.question_reports
  drop constraint if exists question_reports_generator_id_check;
alter table public.question_reports
  add constraint question_reports_generator_id_check
    check (generator_id is null or generator_id ~ '^[A-Za-z0-9._-]{1,40}$');

alter table public.question_reports
  add column if not exists template_id text
    check (template_id is null or template_id ~ '^[a-z0-9_]{1,40}$'),
  add column if not exists seed bigint
    check (seed is null or seed between 0 and 4294967295),
  add column if not exists difficulty text
    check (difficulty is null or difficulty in ('standard_plus', 'hard')),
  add column if not exists part text
    check (part is null or part in ('part1_mcq', 'part2_tf', 'part3_short')),
  add column if not exists is_euclid boolean,
  add column if not exists question_snapshot jsonb
    check (
      question_snapshot is null
      or (jsonb_typeof(question_snapshot) = 'object' and octet_length(question_snapshot::text) <= 65536)
    );

-- Các cột mới KHÔNG được grant cho authenticated: biết (template_id, seed) là dựng lại
-- được đáp án, và question_snapshot chứa cả đáp án. Server ghi bằng service_role sau khi
-- kiểm tra câu hỏi thuộc bài thi của chính người báo lỗi.
comment on column public.question_reports.question_snapshot is
  'Câu hỏi đúng như sinh viên thấy, kèm answer_key và solution. Không grant cho client.';

create index if not exists question_reports_template_idx
  on public.question_reports (template_id, status)
  where template_id is not null;

-- =============================================================================
-- 3. Barem 4–4–2 cho Đại số tuyến tính (bài đã tạo giữ barem cũ trong exam_attempts.sections)
-- =============================================================================

update public.subjects
set exam_config =
      jsonb_set(
        jsonb_set(exam_config, '{parts,0,scoring,points}', '0.5'),
        '{parts,2,scoring,points}', '0.5'
      ) - 'scoringNote'
where slug = 'dai-so-tuyen-tinh'
  and exam_config #>> '{parts,0,type}' = 'mcq'
  and exam_config #>> '{parts,2,type}' = 'short_answer';

commit;

-- =============================================================================
-- CẤP QUYỀN EUCLID (chạy riêng trong SQL Editor, thay email)
--
--   update public.class_whitelist set include_euclid = true
--   where email = lower('ban-tu-dong-hoa@example.edu.vn')
--   returning email, full_name, include_euclid;      -- không có dòng nào = sai email
--
-- Bạn chưa có trong danh sách lớp thì thêm mới (sau đó bạn tự kích hoạt bằng email + MSSV):
--
--   insert into public.class_whitelist (email, student_id, full_name, include_euclid)
--   values (lower('ban-tu-dong-hoa@example.edu.vn'), 'MSSV', 'Họ tên', true);
--
-- Thu hồi: đặt include_euclid = false.
-- =============================================================================
