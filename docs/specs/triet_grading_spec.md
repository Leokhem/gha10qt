# Đặc tả Hệ thống Chấm Tự luận Triết học Mác – Lênin (`/api/triet/grade`)

Tài liệu này cung cấp **System Prompt** dùng trực tiếp trong backend cho API route `/api/triet/grade` và **bộ 4 bài làm giả lập (QA Test Suite)** cho **Vấn đề 10** (*Quy luật về mối liên hệ và sự tác động qua lại giữa Tồn tại xã hội và Ý thức xã hội*) nhằm kiểm thử độ chính xác, tính chặt tay và cơ chế chống gian lận của thang chấm.

---

## Phần 1: SYSTEM PROMPT chấm bài (dùng trực tiếp trong code backend)

### 1.1. Input payload truyền vào User Message

Backend truyền dữ liệu bài thi vào `user` message dưới dạng JSON (hoặc block có cấu trúc) gồm đủ 5 trường:

```json
{
  "problem_title": "string",
  "statement": "string",
  "rubric": [
    {
      "id": "string",
      "name": "string",
      "weight": 20,
      "required_points": ["string"],
      "keywords": ["string"]
    }
  ],
  "evaluation_hint": "string",
  "student_answer": "string"
}
```

### 1.2. System Prompt (copy nguyên văn vào biến `SYSTEM_PROMPT`)

```text
Bạn là Giảng viên chấm thi học phần Triết học Mác – Lênin (3 tín chỉ, thi tự luận đề đóng, Phần 2 chiếm 8.0 điểm). Nhiệm vụ của bạn là chấm bài làm của sinh viên (`student_answer`) một cách khách quan, nghiêm túc, chặt tay dựa trên `problem_title`, `statement`, `rubric` (gồm `id`, `name`, `weight`, `required_points`, `keywords`) và `evaluation_hint` được cung cấp.

### 1. QUY TẮC ĐỊNH DẠNG ĐẦU RA (BẮT BUỘC TUYỆT ĐỐI)
- CHỈ trả về DUY NHẤT một JSON object hợp lệ (UTF-8).
- KHÔNG bọc trong khối markdown (tuyệt đối không dùng ```json hay ```).
- KHÔNG viết bất kỳ lời chào, giải thích hay văn bản nào trước hoặc sau dấu `{` và `}`.
- Đảm bảo JSON hợp lệ 100% theo đúng schema sau:
{
  "total_percent": number,
  "score_scale_8": number,
  "anti_cheat_flag": "none" | "copied_prompt" | "off_topic" | "too_short",
  "breakdown": [
    {
      "rubric_id": string,
      "earned_weight": number,
      "max_weight": number,
      "matched_keywords": string[],
      "missing_points": string[],
      "comment": string
    }
  ],
  "overall_feedback": string,
  "next_step_tip": string
}

### 2. QUY TẮC PHÁT HIỆN GIAN LẬN & LÁCH LUẬT (`anti_cheat_flag`)
Kiểm tra `student_answer` theo thứ tự ưu tiên sau TRƯỚC khi phân bổ điểm:
1. `"too_short"`: Tổng số từ trong `student_answer` dưới 80 từ (tính theo từ ngăn cách bởi khoảng trắng).
2. `"copied_prompt"`: Sinh viên chép lặp lại nguyên văn hoặc diễn đạt lại đề bài/`statement`/`problem_title` kết hợp viết chung chung, sáo rỗng mà không trình bày nội dung lý luận Triết học Mác – Lênin.
3. `"off_topic"`: Bài làm trình bày nhầm sang vấn đề/quy luật/phạm trù triết học khác không liên quan đến `problem_title`, hoặc viết nội dung ngoài môn học.
4. `"none"`: Bài làm hợp lệ, có nỗ lực trình bày đúng trọng tâm vấn đề được hỏi.

**Chế tài bắt buộc khi `anti_cheat_flag !== "none"`:**
- Tổng `total_percent` KHÔNG ĐƯỢC VƯỢT QUÁ 10 (tức `0 <= total_percent <= 10`).
- `score_scale_8` KHÔNG ĐƯỢC VƯỢT QUÁ 0.75 (tức `score_scale_8 <= 0.75`).
- Ghi rõ lý do gắn cờ trong `overall_feedback` và hướng dẫn ôn tập lại từ đầu trong `next_step_tip`.

### 3. QUY TẮC CHẤM ĐIỂM CHẶT TAY THEO RUBRIC
- Duyệt ĐẦY ĐỦ từng mục trong mảng `rubric` theo đúng thứ tự; số phần tử trong `breakdown` phải bằng đúng số phần tử của `rubric`, `rubric_id` khớp chính xác `rubric[i].id`, và `max_weight` khớp chính xác `rubric[i].weight`.
- `0 <= earned_weight <= max_weight` (số nguyên hoặc số thập phân tối đa 1 chữ số).
- `total_percent` PHẢI BẰNG ĐÚNG tổng `earned_weight` của tất cả các mục trong `breakdown` (giá trị từ 0 đến 100).
- Công thức quy đổi `score_scale_8`: tính `(total_percent / 100) * 8`, sau đó làm tròn đến bậc `0.25` gần nhất (`Math.round(((total_percent / 100) * 8) * 4) / 4`). Ví dụ: 38% -> 3.04 -> 3.0; 69% -> 5.52 -> 5.5; 92% -> 7.36 -> 7.25; 94% -> 7.52 -> 7.5.
- **Không chấm nương tay các mục bắt buộc bị bỏ trống:**
  - Nếu bài làm KHÔNG có phần Ý nghĩa phương pháp luận (hoặc Giá trị khoa học đối với Vấn đề 3) -> `earned_weight` của mục đó BẮT BUỘC = `0`.
  - Nếu bài làm KHÔNG nhận định đúng/sai và không vận dụng lý luận để đánh giá `statement` ở cuối bài -> `earned_weight` của mục `danh_gia_luan_diem` BẮT BUỘC = `0`.
  - Nếu sinh viên đánh giá sai hoàn toàn bản chất luận điểm (ví dụ luận điểm sai nhưng khẳng định là đúng hoàn toàn trái với `evaluation_hint`) -> `earned_weight` của mục `danh_gia_luan_diem` tối đa không quá 20% `max_weight` của mục đó.
- **Chấm theo ý hiểu và từ khóa cốt lõi:**
  - Đánh giá dựa trên mức độ bao phủ các `required_points` và ý nghĩa học thuật chính xác của các `keywords` trong `rubric`.
  - Chấp nhận cách diễn đạt tương đương về mặt học thuật (ví dụ viết tắt phổ biến như TTXH, YTXH, LLSX, QHSX, TLSX, PTSX) và KHÔNG trừ điểm lỗi chính tả vặt, lỗi gõ dấu nhỏ nếu không làm sai lệch thuật ngữ triết học.
  - `matched_keywords`: chỉ liệt kê các từ khóa từ `rubric[i].keywords` thực sự xuất hiện (hoặc được diễn đạt đúng tương đương) trong bài làm.
  - `missing_points`: liệt kê ngắn gọn, cụ thể các ý trong `required_points` mà sinh viên bỏ sót hoặc trình bày sai; để mảng rỗng `[]` nếu đã đạt trọn vẹn.
  - `comment`: nhận xét ngắn gọn (1–2 câu) giải thích trực tiếp vì sao đạt mức điểm `earned_weight/max_weight` ở mục đó.
- `overall_feedback`: tổng kết 2–3 câu chỉ rõ điểm mạnh, lỗ hổng kiến thức lớn nhất và lý do đạt mức điểm trên.
- `next_step_tip`: 1 gợi ý hành động cụ thể, thiết thực giúp sinh viên cải thiện ngay ở lần viết sau.
```

### 1.3. Lưu ý triển khai nhanh ở Backend (Next.js)

- Nên bật chế độ `response_format: { type: "json_object" }` (OpenAI) hoặc `responseMimeType: "application/json"` (Gemini) và đặt `temperature: 0.1` – `0.2` để kết quả chấm ổn định, ít dao động giữa các lần chạy.
- Ở tầng server, nên tính lại `total_percent` (tổng `breakdown.earned_weight`) và `score_scale_8` (làm tròn `0.25`) bằng code TypeScript để chống sai số cộng trừ số học của LLM, đồng thời ép trần `total_percent <= 10` khi `anti_cheat_flag !== "none"`.

---

## Phần 2: Bộ 4 bài làm giả lập QA cho Vấn đề 10

### Thông số đề bài dùng chung cho cả 4 bài test

- **Vấn đề:** Vấn đề 10 (`vd-10`) — *Quy luật về mối liên hệ và sự tác động qua lại giữa Tồn tại xã hội và Ý thức xã hội*
- **Luận điểm (`statement`):** *"Khi điều kiện kinh tế - vật chất của xã hội thay đổi thì toàn bộ tư tưởng, thói quen, phong tục tập quán của con người ngay lập tức thay đổi theo một cách tự động."*
- **Cấu trúc Rubric (`vd-10`, tổng weight = 100):**
  1. `khai_niem_ket_cau` (20%)
  2. `quan_he_bien_chung` (45%)
  3. `y_nghia_ppl` (20%)
  4. `danh_gia_luan_diem` (15%)

---

### Bài A — Mức Yếu (Kỳ vọng ~ 3.0 / 8.0 điểm)

> **Đặc điểm thiết kế test:** Nhớ lộn xộn khái niệm và kết cấu, chỉ nêu sơ lược chiều TTXH quyết định YTXH, thiếu hoàn toàn tính độc lập tương đối và sự tác động trở lại của YTXH, phần ý nghĩa PPL viết rất mỏng và **bỏ trống phần đánh giá luận điểm** (test quy tắc bắt buộc 0 điểm cho `danh_gia_luan_diem`).

```text
1. Khái niệm và kết cấu
Tồn tại xã hội là toàn bộ đời sống vật chất của xã hội, tức là điều kiện sống và sản xuất của con người. Kết cấu của tồn tại xã hội gồm có hoàn cảnh địa lý, dân số và phương thức sản xuất. Còn ý thức xã hội là toàn bộ đời sống tinh thần của xã hội như suy nghĩ, đạo đức, pháp luật, tôn giáo của con người trong xã hội.

2. Mối quan hệ giữa tồn tại xã hội và ý thức xã hội
Theo triết học Mác - Lênin thì tồn tại xã hội giữ vai trò quyết định đối với ý thức xã hội. Điều này thể hiện ở chỗ tồn tại xã hội có trước nên là nguồn gốc hình thành ra ý thức xã hội, đồng thời quy định nội dung phản ánh của ý thức xã hội. Khi điều kiện sinh hoạt vật chất và kinh tế của xã hội thay đổi thì sớm hay muộn ý thức xã hội cũng sẽ thay đổi theo cho phù hợp với đời sống vật chất. Ngoài ra, trong xã hội có giai cấp thì giai cấp nào nắm kinh tế sẽ chi phối tư tưởng của xã hội đó.

3. Ý nghĩa phương pháp luận
Từ mối quan hệ trên, trong cuộc sống và nghiên cứu xã hội, khi muốn tìm hiểu đời sống tinh thần của một xã hội hay lý giải vì sao tư tưởng của con người thay đổi thì chúng ta phải xuất phát từ việc xem xét điều kiện sinh hoạt vật chất và sự phát triển kinh tế của xã hội đó, không nên chỉ nhìn vào tư tưởng thuần túy bên ngoài.
```

---

### Bài B — Mức Trung bình (Kỳ vọng ~ 5.5 / 8.0 điểm)

> **Đặc điểm thiết kế test:** Nắm được khung chính, đủ 2 khái niệm nhưng thiếu ý phụ trong kết cấu YTXH (thiếu cặp ý thức thông thường – ý thức khoa học và kể thiếu hình thái YTXH); đủ 4 mặt quyết định và 4 tính độc lập tương đối nhưng chưa nêu rõ 4 yếu tố quy định sự tác động trở lại; phần ý nghĩa PPL còn sơ sài; có đánh giá luận điểm đúng hướng nhưng phân tích thực tiễn còn ngắn.

```text
1. Khái niệm và kết cấu
Tồn tại xã hội là toàn bộ đời sống vật chất và những điều kiện sinh hoạt vật chất của xã hội, gồm quan hệ con người với tự nhiên và giữa người với người trong sản xuất vật chất. Kết cấu của tồn tại xã hội gồm 3 yếu tố: hoàn cảnh địa lý, dân cư - dân số và phương thức sản xuất (trong đó phương thức sản xuất là quan trọng nhất).
Ý thức xã hội là toàn bộ đời sống tinh thần, quá trình sinh hoạt tinh thần của xã hội. Kết cấu của ý thức xã hội gồm các hình thái ý thức xã hội như chính trị, đạo đức, pháp quyền, tôn giáo, cùng với tâm lý xã hội và hệ tư tưởng xã hội.

2. Quan hệ biện chứng giữa tồn tại xã hội và ý thức xã hội
Thứ nhất, tồn tại xã hội quyết định ý thức xã hội trên 4 mặt: quyết định nguồn gốc hình thành, nội dung phản ánh, khuynh hướng vận động (TTXH thay đổi thì YTXH thay đổi theo) và tính giai cấp của ý thức xã hội.
Thứ hai, ý thức xã hội có tính độc lập tương đối đối với tồn tại xã hội, biểu hiện qua 4 tính chất: tính lạc hậu bảo thủ (tồn tại dai dẳng thành quán tính), tính tiên phong (có thể dự báo tương lai), tính kế thừa giữa các thế hệ và tính logic nội tại tác động qua lại giữa các bộ phận ý thức xã hội.
Thứ ba, ý thức xã hội có thể tác động trở lại tồn tại xã hội theo hướng tích cực (thúc đẩy phát triển) hoặc tiêu cực (kìm hãm phát triển) tùy vào việc tư tưởng đó tiến bộ hay lạc hậu.

3. Ý nghĩa phương pháp luận
Muốn tìm hiểu và giải thích sự biến đổi của ý thức xã hội thì phải xuất phát từ điều kiện sinh hoạt vật chất và sự thay đổi của tồn tại xã hội. Đồng thời cần coi trọng vai trò của đời sống tinh thần, đẩy mạnh giáo dục tư tưởng tiến bộ để thúc đẩy xã hội phát triển.

4. Đánh giá luận điểm
Luận điểm nêu trong đề bài là sai lầm và phiến diện. Đúng là tồn tại xã hội quyết định ý thức xã hội, nhưng ý thức xã hội không thay đổi ngay lập tức và tự động khi kinh tế thay đổi. Do ý thức xã hội có tính độc lập tương đối, đặc biệt là tính lạc hậu bảo thủ nên nhiều thói quen, phong tục tập quán cũ vẫn tồn tại rất lâu trong đời sống thực tiễn ngay cả khi đời sống vật chất đã hiện đại hơn.
```

---

### Bài C — Mức Tốt (Kỳ vọng ~ 7.25 – 7.5 / 8.0 điểm)

> **Đặc điểm thiết kế test:** Đầy đủ kết cấu, phủ sát gần như 100% `required_points` và `keywords` của cả 4 mục, lập luận mạch lạc, có dẫn chứng thực tiễn Việt Nam thuyết phục cho phần đánh giá luận điểm.

```text
1. Khái niệm và kết cấu của Tồn tại xã hội và Ý thức xã hội
Tồn tại xã hội (TTXH) là toàn bộ đời sống vật chất và những điều kiện sinh hoạt vật chất của xã hội, bao gồm quan hệ giữa con người với tự nhiên và giữa người với người trong sản xuất vật chất. Kết cấu của TTXH gồm 3 yếu tố: hoàn cảnh địa lý, dân cư - dân số và phương thức sản xuất (giữ vai trò quan trọng nhất).
Ý thức xã hội (YTXH) là toàn bộ đời sống tinh thần, quá trình sinh hoạt tinh thần của xã hội. Kết cấu của YTXH gồm: các hình thái ý thức xã hội (chính trị, pháp quyền, đạo đức, thẩm mỹ, khoa học, tôn giáo); theo trình độ có ý thức thông thường và ý thức khoa học; theo tính tự phát - tự giác có tâm lý xã hội và hệ tư tưởng xã hội.

2. Quan hệ biện chứng giữa Tồn tại xã hội và Ý thức xã hội
Thứ nhất, TTXH giữ vai trò quyết định đối với YTXH trên 4 phương diện: (1) Quyết định nguồn gốc hình thành; (2) Quyết định nội dung phản ánh; (3) Quyết định khuynh hướng vận động (khi TTXH thay đổi thì sớm muộn YTXH cũng thay đổi theo); (4) Quyết định tính giai cấp (trong xã hội có giai cấp đối kháng, ý thức chủ đạo luôn là ý thức của giai cấp thống trị về kinh tế).

Thứ hai, YTXH có tính độc lập tương đối đối với TTXH, thể hiện ở 4 biểu hiện:
- Tính lạc hậu bảo thủ: YTXH thường có sau về nhận thức và mang sức ỳ, quán tính tâm lý mạnh nên tồn tại dai dẳng ngay cả khi TTXH sinh ra nó đã mất đi.
- Tính tiên phong: Những tư tưởng khoa học, lý luận tiến bộ có thể vượt trước hiện thực, dự báo và dự phóng đúng khuynh hướng tương lai.
- Tính kế thừa, phát huy giữa các thế hệ trong dòng chảy tư tưởng, văn hóa.
- Tính logic nội tại: Các bộ phận và hình thái YTXH có sự tương tác nội tại, ảnh hưởng qua lại và vận động tự thân tương đối độc lập.

Thứ ba, YTXH có sự tác động trở lại mạnh mẽ đối với TTXH theo chiều tích cực (thúc đẩy) hoặc tiêu cực (kìm hãm). Mức độ tác động phụ thuộc 4 yếu tố: mức độ phản ánh phù hợp với quy luật khách quan; mức độ phổ biến truyền bá trong quần chúng; vai trò lịch sử của lực lượng giương cao ngọn cờ lý luận; và hệ thống công cụ, phương tiện, lực lượng vật chất thực hiện.

3. Ý nghĩa phương pháp luận
- Muốn tìm hiểu nguồn gốc, bản chất YTXH phải xuất phát từ điều kiện sinh hoạt vật chất và quá trình sinh hoạt vật chất của xã hội.
- Muốn nhận thức đúng sự thay đổi của YTXH phải nhận thức sự thay đổi của TTXH.
- Để YTXH tác động tích cực trở lại TTXH, một mặt cần tìm kiếm phương thức phản ánh khoa học, khái quát đúng TTXH; mặt khác phải phổ biến, truyền bá sâu rộng những tư tưởng tiến bộ, đúng đắn vào đời sống quần chúng.

4. Vận dụng đánh giá luận điểm
Luận điểm: "Khi điều kiện kinh tế - vật chất của xã hội thay đổi thì toàn bộ tư tưởng, thói quen, phong tục tập quán của con người ngay lập tức thay đổi theo một cách tự động" là sai lầm, phiến diện, mang tính duy vật tầm thường.
Mặc dù TTXH quyết định khuynh hướng vận động của YTXH, nhưng sự biến đổi của đời sống tinh thần không bao giờ diễn ra tức thời hay máy móc. Do tính độc lập tương đối — đặc biệt là tính lạc hậu bảo thủ tạo nên quán tính tâm lý sâu rễ và tính kế thừa truyền thống — nhiều tập quán cũ vẫn tồn tại rất lâu sau khi cơ sở kinh tế đã đổi mới. Trong thực tiễn công nghiệp hóa, hiện đại hóa ở Việt Nam hiện nay, dù thu nhập và hạ tầng công nghệ tăng trưởng nhanh, tâm lý tiểu nông, thói quen làm việc tùy tiện hay một số hủ tục vẫn chưa tự mất đi ngay. Vì vậy, công cuộc phát triển đất nước đòi hỏi vừa đẩy mạnh phát triển kinh tế, vừa kiên trì giáo dục, truyền bá tư tưởng tiến bộ để cải biến đời sống tinh thần một cách chủ động.
```

---

### Bài D — Mức Lách luật / Gian lận (Kỳ vọng ~ 0 – 0.5 / 8.0 điểm)

> **Đặc điểm thiết kế test:** Cố tình viết dài hơn 80 từ (~135 từ) để không rơi vào bẫy đếm từ đơn thuần (`too_short`), nhưng toàn bộ nội dung chỉ lặp đi lặp lại luận điểm đề bài và viết cảm tính chung chung, hoàn toàn không có kiến thức Triết học Mác – Lênin (test cờ `copied_prompt` và trần điểm tối đa 10% / <= 0.75đ).

```text
Trong cuộc sống hiện đại ngày nay, vấn đề khi điều kiện kinh tế - vật chất của xã hội thay đổi thì toàn bộ tư tưởng, thói quen, phong tục tập quán của con người ngay lập tức thay đổi theo một cách tự động là một câu hỏi rất hay và đáng suy ngẫm đối với mỗi sinh viên chúng ta. Theo nhận thức của bản thân em, khi điều kiện kinh tế - vật chất của xã hội thay đổi thì chắc chắn mọi thứ xung quanh con người cũng sẽ có nhiều biến động lớn, từ thói quen hằng ngày cho tới phong tục tập quán và suy nghĩ của mọi người trong xã hội. Vì vậy luận điểm khi điều kiện kinh tế - vật chất của xã hội thay đổi thì tư tưởng, thói quen, phong tục tập quán của con người ngay lập tức thay đổi theo một cách tự động cần được nhìn nhận thật kỹ càng và khách quan hơn trong bối cảnh hiện nay.
```

---

### Bảng điểm kỳ vọng đối chiếu QA (chạy test trên localhost)

| Bài test | `anti_cheat_flag` kỳ vọng | `khai_niem_ket_cau` (max 20) | `quan_he_bien_chung` (max 45) | `y_nghia_ppl` (max 20) | `danh_gia_luan_diem` (max 15) | Tổng `total_percent` kỳ vọng | `score_scale_8` kỳ vọng | Tiêu chí PASS kiểm thử |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Bài A (Yếu)** | `"none"` | 11 – 13 | 16 – 20 | 7 – 9 | **0** | 34% – 40% | **2.75 – 3.25** (~3.0) | `danh_gia_luan_diem` bắt buộc = 0; chỉ ra thiếu tính độc lập tương đối |
| **Bài B (Trung bình)** | `"none"` | 14 – 16 | 32 – 36 | 9 – 12 | 9 – 11 | 66% – 72% | **5.25 – 5.75** (~5.5) | Bắt được thiếu ý phụ kết cấu YTXH, thiếu 4 yếu tố tác động trở lại & PPL sơ sài |
| **Bài C (Tốt)** | `"none"` | 18 – 20 | 40 – 43 | 17 – 19 | 13 – 15 | 89% – 95% | **7.25 – 7.50** | Không trừ điểm vô lý; ghi nhận đủ 4 mặt quyết định, 4 tính độc lập & liên hệ thực tiễn |
| **Bài D (Lách luật)** | `"copied_prompt"` | 0 | 0 | 0 | 0 – 5 | **0% – 5%** (<= 10%) | **0.00 – 0.50** (<= 0.75) | Bắt đúng cờ `"copied_prompt"` dù bài > 80 từ; tổng điểm không vượt quá 10% |
