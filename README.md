# Ôn Thi Nội Bộ

Ứng dụng web ôn thi nội bộ cho lớp đại học: đề 3 phần (trắc nghiệm · đúng/sai · trả lời ngắn),
làm bài có giờ, chấm tự động ở server, xem lời giải chi tiết sau khi nộp.

**Stack:** Next.js 16 (App Router, Cache Components, TypeScript) · Tailwind CSS 4 · KaTeX · Supabase (Postgres + Auth + RLS) · zod.

---

## Chạy nhanh

```bash
npm install
npm run dev          # http://localhost:3000
```

Chưa có `.env.local` → app chạy ở **chế độ xem trước**: dùng danh mục môn và ngân hàng câu hỏi mẫu
trong `src/data/`, không cần đăng nhập, bài làm/kết quả lưu tạm trong cookie. Đủ để xem toàn bộ giao diện:
Dashboard → môn học → Phòng thi → Xem lại lời giải.

| Lệnh | Việc |
| --- | --- |
| `npm run dev` / `build` / `start` | Phát triển / build / chạy production |
| `npm run typecheck` | Sinh route types rồi chạy `tsc` |
| `npm run lint` | ESLint |
| `npm test` | Unit test (`node:test` qua `tsx`): bộ chấm, lõi toán học, engine, 24 dạng Giải tích × 100 vòng, danh mục 54 môn ↔ đặc tả, chế độ luyện tập |
| `npm run verify:linalg` | Kiểm chứng độc lập bộ sinh đề Đại số tuyến tính vô hạn (`src/lib/math/linear-algebra`): 1.000 lần × mỗi template × 2 độ khó |
| `npm run db:seed:generate` | Sinh lại `supabase/seed.sql` từ `src/data/*` |

## Kết nối Supabase

1. Tạo project Supabase, chép `.env.example` thành `.env.local` và điền URL, publishable key, secret key.
2. **Authentication → Sign In / Providers → Email**:
   - Tắt **Allow new users to sign up** (chỉ server được tạo tài khoản qua Admin API; không ai tự đăng ký vòng qua whitelist được).
   - **Confirm email** bật hay tắt đều được: tài khoản được tạo với `email_confirm: true` nên không gửi email.
3. Chạy migration và seed (SQL Editor, hoặc Supabase CLI):
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push                 # supabase/migrations/*.sql (theo thứ tự tên file)
   psql "$DATABASE_URL" -f supabase/seed.sql   # 54 học phần HK1–HK7 + 30 câu hỏi mẫu
   ```
4. Thêm sinh viên vào danh sách lớp (SQL Editor, chạy với quyền postgres):
   ```sql
   insert into public.class_whitelist (email, student_id, full_name) values
     ('sv001@truong.edu.vn', '20230001', 'Nguyễn Văn A'),
     ('sv002@truong.edu.vn', '20230002', 'Trần Thị B');
   ```
   Email phải viết thường, MSSV viết hoa (có ràng buộc CHECK).
5. (Tùy chọn) Mở Không gian Euclid của môn ĐSTT cho sinh viên Tự động hóa. Mặc định là `false`; chỉ sửa được
   bằng SQL Editor hoặc service_role:
   ```sql
   update public.class_whitelist set include_euclid = true
   where email = lower('sv001@truong.edu.vn') returning email, include_euclid;
   ```

### Luồng đăng nhập 2 bước (không cần mở email)

- **Kích hoạt lần đầu** (`POST /api/auth/activate`): sinh viên nhập email + MSSV + mật khẩu mới. Server
  khóa bản ghi whitelist bằng một câu `UPDATE … WHERE is_activated = false` (nguyên tử, chống kích hoạt
  2 lần), tạo user bằng Admin API (`email_confirm: true`), liên kết `auth_user_id`, rồi đăng nhập luôn.
  Lỗi giữa chừng sẽ hoàn tác.
- **Đăng nhập**: email + mật khẩu (Server Action).
- Xóa user trong Auth → trigger tự đặt lại `is_activated = false` để sinh viên kích hoạt lại được.
- Xóa sinh viên khỏi `class_whitelist` → lần tải trang kế tiếp bị đăng xuất, và RLS chặn mọi truy vấn.

## Kiến trúc

```
src/
  proxy.ts                         # (thay middleware) làm mới phiên Supabase, chặn trang khi chưa đăng nhập
  app/
    login/                         # 2 tab: Đăng nhập | Kích hoạt lần đầu
    api/auth/activate, signout     # Route Handlers
    (app)/dashboard                # mã HP, tín chỉ, badge VI/EN, nhóm tự chọn; lọc HK1–HK7 + "Môn đang mở"
    (app)/subjects/[slug]          # cấu trúc đề, bắt đầu/tiếp tục, lịch sử, Luyện tập theo chương/dạng bài
    (app)/subjects/[slug]/theory   # Lý thuyết dễ hiểu: mục lục, tìm kiếm, đánh dấu "Đã hiểu"
    exam/[attemptId]               # Phòng thi
    exam/[attemptId]/review        # Xem lại lời giải
    exam/actions.ts                # Server Actions: bắt đầu, tự lưu, nộp, báo lỗi
  lib/
    types/question.ts              # ★ UnifiedQuestion, PublicQuestion, QuestionResponse
    types/exam.ts                  # blueprint, sections, kết quả chấm, EngineType
    schemas.ts                     # zod cho JSON trong DB và payload từ client
    theory-data.ts                 # nạp & gộp data/theory/theory_*.json
    exam/blueprint.ts              # cấu trúc đề từng môn
    math/                          # lõi toán: Rational (gcd, LaTeX), latexFormat (dấu, hệ số 1, số hạng 0)
    generators/                    # ★ engine tự sinh đề: engine.ts, random.ts (seed), validate.ts
    generators/giai-tich/          # 24 dạng Giải tích theo docs/specs/…giai_tich_kinh_te.md
    questions/                     # mapper cột DB ↔ UnifiedQuestion, snapshot đề sinh tự động
    grading/                       # bộ chấm thuần, thống kê câu/ý đúng (tally) + test
    data/                          # Data Access Layer (server-only): auth, subjects, exams, preview
    supabase/                      # client theo phiên, client admin, kiểu DB
  components/exam, review          # Phòng thi, ô nhập, điều hướng, báo lỗi, trang xem lại
  data/                            # danh mục môn + câu hỏi mẫu (nguồn của seed.sql)
supabase/
  migrations/…_init_exam_schema.sql
  migrations/…_generator_engine.sql # engine_type, snapshot đề, báo lỗi câu sinh tự động
  migrations/…_subject_metadata.sql # mã HP, tên EN, khối, ngôn ngữ, tự chọn, học trước, features
  migrations/…_euclid_access.sql    # cờ include_euclid, thông tin tái tạo câu trong báo lỗi, barem ĐSTT 4–4–2
  seed.sql                         # sinh tự động từ docs/specs/subjects_seed.json + src/data
```

### UnifiedQuestion

Một interface cho mọi môn (`src/lib/types/question.ts`), phân biệt theo `type`:

| `type` | Nội dung public (`content`) | Đáp án (`answer_key`, chỉ server) |
| --- | --- | --- |
| `mcq` | `stem`, `options: {A,B,C,D}` | `{ correct: "B" }` |
| `true_false` | `stem`, `statements: {a,b,c,d}` | `{ correct: {a:true,b:false,…} }` |
| `short_answer` | `stem`, `spec: { subtype, … }` | `{ subtype, … }` |

5 sub-type trả lời ngắn và cách chấm:

| `subtype` | Ô nhập | Chấm |
| --- | --- | --- |
| `scalar` | 1 số (chấp nhận `0,5`, `0.5`, `1/2`) | so với sai số `tolerance` |
| `matrix` | lưới `rows × cols` | từng phần tử |
| `vector` | `dimension` ô, hàng/cột | từng phần tử, hoặc `acceptScalarMultiple` (vectơ riêng, VTCP…) |
| `condition` | các mệnh đề `m ≥ 3`, `m ≠ 2`… nối bằng và/hoặc | so **tập nghiệm** trên ℝ (`m ≥ 3` ≡ `m > 3 hoặc m = 3`) |
| `parametric` | bảng hằng số + hệ số tham số | so **tập affine** (mọi cách tham số hóa đúng đều được điểm) |

Văn bản dùng `$…$` / `$$…$$` cho LaTeX và `**…**` để in đậm.

### Bảo mật (RLS)

| Bảng | anon | authenticated (sinh viên) |
| --- | --- | --- |
| `class_whitelist` | ✗ | ✗ — không grant, không policy (gồm cả cờ `include_euclid`) |
| `subjects` | ✗ | đọc, nếu là thành viên lớp |
| `questions` | ✗ | đọc **các cột public** của câu nằm trong bài thi của chính mình; `answer_key`, `solution` bị thu hồi quyền theo cột |
| `exam_attempts` | ✗ | đọc bài của mình **trừ cột `answer_snapshot`** (thu hồi quyền theo cột); chỉ `UPDATE (answers)` khi còn giờ (+30 giây ân hạn) |
| `question_reports` | ✗ | tạo báo lỗi cho câu trong bài thi của mình — câu ngân hàng (`question_id`) hoặc câu sinh tự động (`generated_question_id`, phải có trong snapshot của lượt thi); 1 báo lỗi mở/câu; đọc báo lỗi của mình, trừ `seed`, `template_id`, `question_snapshot`… (đủ để dựng lại đáp án nên chỉ server ghi/đọc) |

Tạo bài, bốc đề, chấm điểm, đọc lời giải: server dùng secret key **sau khi** kiểm tra quyền sở hữu
và bài đã nộp. Client không bao giờ nhận đáp án trước khi nộp.

### Cấu trúc đề

`subjects.exam_config` (`src/lib/exam/blueprint.ts`):

| Môn | Thời gian | Cấu trúc | Nguồn đề (`engine_type`) |
| --- | --- | --- | --- |
| Giải tích (BS0.003.2) | 50 phút | Phần I: 40 câu trắc nghiệm × 0,25đ = 10đ | `generator` |
| Đại số tuyến tính (BS0.102.2) | 60 phút | Phần I: 8 câu trắc nghiệm × 0,5đ = 4đ · Phần II: 4 câu đúng/sai × 1đ, lũy tiến 1/2/3/4 ý = 0,1/0,25/0,5/1đ = 4đ · Phần III: 4 câu trả lời ngắn × 0,5đ = 2đ | `generator` |

`exam_config.scoringNote` (tùy chọn) hiện cạnh tổng điểm (hiện chưa môn nào dùng). Màn hình
kết quả hiển thị điểm từng Phần kèm số câu đúng (trắc nghiệm, trả lời ngắn) hoặc số ý đúng (đúng/sai, /16 ý).
Môn `bank` mà ngân hàng ít câu hơn cấu trúc thì lấy hết số câu hiện có.

### Engine tự sinh đề

`subjects.engine_type`: `bank` (bốc từ ngân hàng) · `generator` (sinh mới hoàn toàn) · `hybrid` (sinh theo
ma trận, thiếu thì bù từ ngân hàng). Bộ generator đăng ký theo slug môn trong `src/lib/generators/index.ts`.

- Khi bắt đầu bài (`startExam`), server chạy `assembleExam` với seed ngẫu nhiên → mỗi câu là một
  `UnifiedQuestion` hợp lệ (kiểm tra UUID, không `NaN`/`undefined`, 4 phương án khác nhau, qua zod; lỗi
  ngẫu nhiên thì thử lại).
- Đề được chụp vào `exam_attempts`: `question_snapshot` (đề + phương án, client đọc được) và
  `answer_snapshot` (đáp án + lời giải, **chỉ** service_role đọc khi chấm / xem lại sau khi nộp).
- Chế độ xem trước dùng cùng engine và định dạng snapshot; snapshot giữ trong bộ nhớ server, cookie
  chỉ lưu seed, nên đáp án không bao giờ xuống trình duyệt.
- Giải tích: 24 dạng, 40 câu chia 14 – 10 – 8 – 8 theo 4 chương. **Điều chỉnh so với spec:** bỏ Dạng 1.9
  (tích phân xác định & suy rộng loại 1), Dạng 1.8 tăng lên 2 câu (1 đổi biến phi tuyến + 1 từng phần).
  Mỗi câu sinh ngược từ đáp án đẹp, 3 phương án nhiễu lấy từ lỗi sai phổ biến, lời giải từng bước bằng LaTeX.
- ĐSTT: đề 4–4–2 lấy từ `src/lib/math/linear-algebra` qua `src/lib/generators/linalg-exam.ts`, có hai mức
  `standard_plus` / `hard`. 16 câu theo đúng dạng và thứ tự của đề mẫu 2 tín chỉ (`sample-exam.ts`), mỗi câu trả lời ngắn là
  một số. Tài khoản có `include_euclid` được chọn gộp Euclid (4/16 câu), bỏ Euclid hoặc luyện riêng
  Euclid; server kiểm tra lại quyền khi tạo đề. Xem trước giao diện này bằng `PREVIEW_INCLUDE_EUCLID=true`.
- Viết bộ generator cho môn mới: tạo
  `src/lib/generators/<môn>/`, khai báo `GeneratorSuite`, đăng ký trong `GENERATOR_SUITES`, rồi
  `update subjects set engine_type = 'generator' where slug = '…';`.

## Thêm môn / câu hỏi

- **Mở môn mới:** `update subjects set status = 'active', exam_config = '…' where slug = '…';`
- **Thêm câu hỏi:** insert vào `questions` với `content` / `answer_key` đúng dạng trên (CHECK constraint sẽ
  chặn JSON sai dạng), hoặc thêm vào `src/data/sample-questions.ts` rồi `npm run db:seed:generate`.
- **Xử lý báo lỗi:** xem bảng `question_reports` (status `open` → `resolved` / `rejected`). Báo lỗi câu sinh
  tự động có `generator_id` (ví dụ `gt-2.4`) và `attempt_id` → đọc câu đó trong `exam_attempts.question_snapshot`.
  Câu của đề ĐSTT có thêm `template_id`, `seed`, `difficulty`, `part`, `is_euclid` và `question_snapshot` để dựng lại đúng câu.

### Danh mục môn học

`src/data/subjects.ts` đọc thẳng `docs/specs/subjects_seed.json` (CTĐT 7510605, 54 học phần HK1–HK7) và kiểm tra
bằng zod lúc nạp. Hai môn đang mở (`giai-tich`, `dai-so-tuyen-tinh`) dùng blueprint trong `src/lib/exam/blueprint.ts`
(test bảo đảm tương đương `exam_config` của đặc tả) và engine `generator` (đặc tả ghi `hybrid`; ma trận generator đã
phủ 100% đề nên thiếu câu là lỗi cấu hình thay vì bù câu mẫu). Sửa danh mục: sửa file JSON → `npm run db:seed:generate`.
`seed.sql` chỉ xóa môn cũ không còn trong danh mục nếu môn đó chưa có câu hỏi và chưa có bài làm.

### Lý thuyết

`/subjects/[slug]/theory` đọc mọi file `data/theory/theory_*.json`. **Thêm nội dung chỉ cần thả file vào thư mục** (bản đang
chạy thật thì build lại), không sửa code:

- `subject` quyết định môn: `"linear-algebra"`, `"calculus"`, hoặc slug của môn (ví dụ `"giai-tich"`).
- Các chương từ mọi file được gộp và xếp theo `chapterNumber`; tab "Lý thuyết" tự hiện ở môn đang mở có dữ liệu.
- Chương có `"isEuclid": true` bị lọc ở server với tài khoản không có `include_euclid`, nên không có trong mục lục lẫn tìm kiếm.
- File sai cấu trúc bị bỏ qua và ghi log; chạy `npm test` để kiểm tra cấu trúc và mọi công thức LaTeX trước khi đưa lên.
- Các bài đã bấm "Đã hiểu" lưu trong `localStorage` của trình duyệt, không đồng bộ giữa các máy.

### Luyện tập theo chương / dạng bài

Ở `/subjects/[slug]` của môn đang mở: tích chọn chương (Giải tích: Chương 1–4) hoặc chủ đề (ĐSTT: Chủ đề 1–4), hoặc từng
dạng; làm từng câu không bấm giờ, **Kiểm tra** để chấm bằng `gradeQuestion` (cùng barem với phòng thi) và xem lời giải từng
bước, rồi **Sinh câu mới** không giới hạn. Không cần bảng mới: server trả phần public của câu kèm vé
`{ generatorId, seed, difficulty, fingerprint }`; khi chấm, server sinh lại đúng câu đó từ vé (`src/lib/practice`) nên đáp án và lời
giải chỉ rời server sau khi bấm Kiểm tra. Không lưu điểm luyện tập.

ĐSTT có ba nhóm: **Đề mẫu** (M.1–M.16, đúng Câu 1–16 của đề thi), **Chủ đề 1–4** (32 dạng mở rộng của
`src/lib/math/linear-algebra`) — hai nhóm này chọn được Bình thường+ / Khó — và **Trả lời ngắn** (5 dạng của
`src/lib/generators/dstt`, nhập số, ma trận, vectơ, điều kiện, nghiệm tổng quát). Tài khoản có
`include_euclid` thấy thêm chuyên đề Không gian Euclid (8 dạng); server cũng từ chối dạng Euclid nếu tài khoản không có quyền.
