-- =============================================================================
-- 1. Giải tích: thời gian làm bài 50 → 60 phút
-- 2. Đề luyện theo chương: exam_attempts.exam_mode + chapter_keys
-- 3. Chat nội bộ lớp học: public.chat_messages (RLS + Realtime)
--
-- Chạy sau 20261213180000_subject_metadata.sql. Idempotent ở mức hợp lý: có thể
-- chạy lại an toàn phần UPDATE; phần tạo bảng / cột chỉ chạy một lần.
-- =============================================================================

-- =============================================================================
-- 1. subjects: Giải tích 60 phút
--    Thời gian làm bài nằm trong exam_config.durationMinutes (blueprint của engine,
--    tương ứng duration_minutes của docs/specs/subjects_seed.json).
-- =============================================================================

update public.subjects
set exam_config = jsonb_set(exam_config, '{durationMinutes}', '60'::jsonb)
where slug = 'giai-tich'
  and exam_config is not null
  and exam_config -> 'durationMinutes' is distinct from '60'::jsonb;

-- =============================================================================
-- 2. exam_attempts: chế độ đề
--    standard : đề thi thử chuẩn (toàn bộ chương trình)
--    chapters : đề luyện theo chương — chapter_keys là các chương đã chọn ('1'..'6')
-- =============================================================================

alter table public.exam_attempts
  add column exam_mode text not null default 'standard'
    check (exam_mode in ('standard', 'chapters')),
  add column chapter_keys text[] not null default '{}'
    check (cardinality(chapter_keys) <= 10),
  add constraint exam_attempts_chapter_mode_consistent
    check ((exam_mode = 'chapters') = (cardinality(chapter_keys) > 0));

comment on column public.exam_attempts.chapter_keys is
  'Đề luyện theo chương: các chương đã chọn (theo danh mục src/lib/exam/chapters.ts). Rỗng với đề chuẩn.';

-- Bảng dùng column grant (xem 20261213120000_generator_engine.sql) → cấp thêm 2 cột mới.
-- Chỉ SELECT: cột do server ghi bằng service_role lúc tạo bài, client không sửa được.
grant select (exam_mode, chapter_keys) on public.exam_attempts to authenticated;

-- =============================================================================
-- 3. chat_messages — chat nội bộ lớp (3 phòng)
-- =============================================================================

create table public.chat_messages (
  id           uuid primary key default gen_random_uuid(),
  room         text not null check (room in ('general', 'giai-tich', 'dai-so-tuyen-tinh')),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sender_name  text not null,
  content      text not null check (char_length(trim(content)) between 1 and 500),
  created_at   timestamptz not null default now()
);

comment on table public.chat_messages is
  'Chat nội bộ lớp. Chỉ thành viên lớp (class_whitelist đã kích hoạt) được đọc / gửi; sender_name do trigger gán từ class_whitelist.full_name.';

-- Tải 40 tin mới nhất của một phòng + "Tải thêm tin cũ" (keyset theo created_at).
create index chat_messages_room_created_idx on public.chat_messages (room, created_at desc);
-- Kiểm tra cooldown chống spam theo người gửi.
create index chat_messages_user_created_idx on public.chat_messages (user_id, created_at desc);

-- Không tin tên / thời điểm từ client: trigger gán sender_name từ danh sách lớp,
-- ép created_at = now() và chặn gửi dồn dập (cooldown 1,5 giây / tin / người).
create or replace function private.chat_messages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  select coalesce(nullif(btrim(w.full_name), ''), w.email)
    into v_name
  from public.class_whitelist w
  where w.auth_user_id = new.user_id
    and w.is_activated;

  if v_name is null then
    raise exception 'chat_not_member' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.chat_messages m
    where m.user_id = new.user_id
      and m.created_at > clock_timestamp() - interval '1.5 seconds'
  ) then
    raise exception 'chat_cooldown' using errcode = 'P0001', hint = 'Gửi chậm lại một chút.';
  end if;

  new.sender_name := left(v_name, 120);
  new.content := btrim(new.content);
  new.created_at := clock_timestamp();
  return new;
end;
$$;

revoke all on function private.chat_messages_before_insert() from public, anon, authenticated;

create trigger chat_messages_before_insert
  before insert on public.chat_messages
  for each row execute function private.chat_messages_before_insert();

-- ---- RLS + GRANT ------------------------------------------------------------------
alter table public.chat_messages enable row level security;

-- Supabase mặc định GRANT ALL cho anon/authenticated trên schema public → thu hồi hết.
revoke all on table public.chat_messages from anon, authenticated;

grant select on public.chat_messages to authenticated;
-- sender_name / created_at / id do server & trigger quyết định.
grant insert (room, user_id, content) on public.chat_messages to authenticated;

create policy "chat_messages: thành viên lớp được xem"
  on public.chat_messages for select
  to authenticated
  using ((select private.is_class_member()));

create policy "chat_messages: thành viên lớp gửi tin của chính mình"
  on public.chat_messages for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_class_member())
  );

-- Không có policy UPDATE / DELETE: tin nhắn không sửa, không xóa từ client.

-- ---- Realtime ---------------------------------------------------------------------
-- Client chỉ subscribe khi mở khung chat; Realtime áp dụng đúng policy SELECT ở trên.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
     ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end;
$$;
