-- =============================================================================
-- Metadata học phần theo CTĐT (docs/specs/subjects_seed.json)
--   code              mã học phần, ví dụ 'BS0.003.2' (duy nhất)
--   name_en           tên tiếng Anh
--   block             khối kiến thức: DC | CS | CMN | CN ...
--   language          ngôn ngữ giảng dạy: vi | en (badge VI / EN trên Dashboard)
--   is_elective       môn tự chọn
--   elective_group    nhóm tự chọn (ví dụ 'HK3_OPT1'): sinh viên chọn 1 môn trong nhóm
--   prerequisite_code mã học phần học trước
--   features          { has_latex, has_code_block, has_flashcards }
--
-- Cột mới nằm trong bảng đã `grant select … to authenticated` nên sinh viên đọc
-- được ngay; không có cột nào nhạy cảm.
-- =============================================================================

alter table public.subjects
  add column code text
    check (code is null or code ~ '^[A-Z]{2}[0-9]{1,2}\.[0-9]{3}\.[0-9]{1,2}$'),
  add column name_en text
    check (name_en is null or char_length(name_en) between 1 and 200),
  add column block text
    check (block is null or block ~ '^[A-Z]{1,8}$'),
  add column language text not null default 'vi'
    check (language in ('vi', 'en')),
  add column is_elective boolean not null default false,
  add column elective_group text
    check (elective_group is null or elective_group ~ '^[A-Z0-9_]{1,32}$'),
  add column prerequisite_code text
    check (prerequisite_code is null or prerequisite_code ~ '^[A-Z]{2}[0-9]{1,2}\.[0-9]{3}\.[0-9]{1,2}$'),
  add column features jsonb not null default '{}'::jsonb
    check (jsonb_typeof(features) = 'object'),
  add constraint subjects_code_key unique (code),
  -- Chỉ môn tự chọn mới thuộc một nhóm tự chọn.
  add constraint subjects_elective_group_requires_elective
    check (elective_group is null or is_elective),
  add constraint subjects_prerequisite_not_self
    check (prerequisite_code is null or prerequisite_code is distinct from code);

comment on column public.subjects.code is 'Mã học phần theo CTĐT, ví dụ BS0.003.2.';
comment on column public.subjects.language is 'Ngôn ngữ giảng dạy: vi | en.';
comment on column public.subjects.elective_group is
  'Nhóm môn tự chọn (ví dụ HK3_OPT1); sinh viên chọn 1 môn trong mỗi nhóm.';
comment on column public.subjects.features is
  'Tính năng nội dung: { has_latex, has_code_block, has_flashcards }.';

create index subjects_elective_group_idx on public.subjects (elective_group) where elective_group is not null;
