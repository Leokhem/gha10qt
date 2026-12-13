# Đặc tả Cấu trúc Dạng bài & Sinh đề Trắc nghiệm Tự động — Môn Giải tích (Kinh tế)

> **Nguồn tài liệu:** *Bài tập Giải tích (Kinh tế)* — Bộ môn Toán Giải tích (23 trang, gồm 4 Chương, tổng cộng 148 câu trắc nghiệm và hệ thống bài tập tự luận đi kèm).
>
> **Cấu trúc đề mục tiêu:** 40 câu trắc nghiệm 4 lựa chọn (A/B/C/D), thời gian làm bài 50 phút (trung bình $1{,}25\text{ phút} = 75\text{ giây/câu}$).
>
> **Lưu ý về nguồn dữ liệu gốc:** File PDF không kèm bảng đáp án in sẵn, không có ma trận đề mẫu và không chứa các bài toán lời văn kinh tế (hàm chi phí biên, doanh thu, độ co giãn, thặng dư...). Vì vậy:
>
> * **Ước lượng số câu** trong đề 40 câu được quy đổi tỷ lệ từ mật độ 148 câu trắc nghiệm trong PDF (Chương 1: 73 câu – $49{,}3\%$; Chương 2: 26 câu – $17{,}6\%$; Chương 3: 25 câu – $16{,}9\%$; Chương 4: 24 câu – $16{,}2\%$), có điều chỉnh cân bằng cho đề thi tổng hợp 4 chương ($14 - 10 - 8 - 8$).
>
> * **Đáp án đúng** ở các ví dụ tiêu biểu đã được giải và kiểm chứng toán học trực tiếp.

## CHƯƠNG 1: HÀM SỐ MỘT BIẾN

*(Phạm vi PDF: Trang 1–10. Tự luận: Bài 1–4. Trắc nghiệm: Câu 1–70 gồm 3 mục lớn: Giới hạn & liên tục, Đạo hàm & vi phân, Tích phân bất định; đã loại bỏ Mục IV — Tích phân suy rộng loại 1, Câu 71–73 theo yêu cầu).*

### Dạng 1.1: Giới hạn một bên và giới hạn tại vô cực chứa hàm mũ, phân thức, lượng giác bị chặn

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Thường yêu cầu tính cặp giới hạn $(L_1, L_2)$ khi $x \to 0^+, 0^-$ hoặc $x \to +\infty, -\infty$.

  * Mẫu hàm 1 (mũ nghịch đảo tại $0^\pm$):
    

    $$
    f(x) = \frac{a}{b + c^{\frac{1}{x}}} + d \cdot \frac{\sin(kx)}{x} \quad \text{hoặc} \quad f(x) = a + e^{\frac{1}{x}} + x\arctan\frac{1}{x}
    $$

    
    với $a, b, d, k \in \mathbb{Z}^*$, cơ số $c > 1$ (thường $c \in \{e, 2, 3\}$). Ràng buộc $b > 0$ để mẫu không triệt tiêu.

  * Mẫu hàm 2 (hàm mũ tại $\pm\infty$):
    

    $$
    f(x) = \frac{a + p^x}{b + q^x} + \frac{\sin(kx)}{x} \quad \text{hoặc} \quad \frac{a + p^x}{b + q^x} + x\sin\frac{1}{x}
    $$

    
    với $p, q \in \mathbb{Z}, p, q \ge 2, p \ne q$; $a, b \in \mathbb{Z}^+$. Khi $p < q$, giới hạn tại $+\infty$ cho $0$, tại $-\infty$ cho $\frac{a}{b}$; khi $p > q$, giới hạn tại $+\infty$ là $+\infty$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Đảo ngược giá trị của $L_1$ và $L_2$ (nhầm $e^{+\infty} = 0$ và $e^{-\infty} = +\infty$).

  2. Quên cộng số hạng thứ hai (như $\lim_{x \to 0}\frac{\sin x}{x} = 1$ hoặc $\lim_{x \to \pm\infty} x\sin\frac{1}{x} = 1$).

  3. Nhầm $\lim_{x \to -\infty} \frac{a + p^x}{b + q^x} = 0$ thay vì $\frac{a}{b}$ (quên rằng $p^x \to 0$ khi $x \to -\infty$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 2 (Trang 3):** Tìm các giới hạn $L_1 = \lim_{x \to 0^+} \frac{1}{1 + e^{\frac{1}{x}}}$ và $L_2 = \lim_{x \to 0^-} \frac{1}{1 + e^{\frac{1}{x}}}$

    * A. $L_1 = \frac{3}{2}$ và $L_2 = \frac{1}{3}$.

    * B. $L_1 = 0$ và $L_2 = 1$.

    * C. $L_1 = \frac{1}{2}$ và $L_2 = 1$.

    * D. $L_1 = 1$ và $L_2 = \frac{1}{2}$.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Câu 4 (Trang 4):** Tìm các giới hạn $L_1 = \lim_{x \to +\infty} \left(\frac{1 + 2^x}{2 + 3^x} + \frac{\sin x}{x}\right)$ và $L_2 = \lim_{x \to -\infty} \left(\frac{1 + 2^x}{2 + 3^x} + \frac{\sin x}{x}\right)$

    * A. $L_1 = \frac{1}{2}, L_2 = 0$.

    * B. $L_1 = \frac{3}{2}, L_2 = \frac{1}{3}$.

    * C. $L_1 = 0, L_2 = 1$.

    * D. $L_1 = 0, L_2 = \frac{1}{2}$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 1.2: Giới hạn vô định $\infty - \infty$ chứa căn thức và dạng $\frac{0}{0}$ dùng vô cùng bé tương đương

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Nhóm** $\infty - \infty$ **chứa căn:**
    

    $$
    \lim_{x \to \pm\infty} \left(ax - \sqrt{a^2 x^2 + bx + c}\right) \quad \text{hoặc} \quad \lim_{x \to +\infty} \left(\sqrt[3]{x^3 + px} - \sqrt{x^2 + qx}\right)
    $$

    
    với $a \in \{1, 2\}$, $b \in 2a\mathbb{Z}^*$ để kết quả $-\frac{b}{2a}$ là số nguyên; khi $x \to -\infty$ phải chú ý $\sqrt{x^2} = |x| = -x$.

  * **Nhóm** $\frac{0}{0}$ **dùng vô cùng bé tương đương (khi** $x \to 0$**):**

    * Kết hợp các VCB chuẩn: $\sin u \sim u$, $\tan u \sim u$, $\arcsin u \sim u$, $\arctan u \sim u$, $\ln(1+u) \sim u$, $e^u - 1 \sim u$, $a^u - 1 \sim u\ln a$, $1 - \cos u \sim \frac{u^2}{2}$, $(1+u)^\alpha - 1 \sim \alpha u$.

    * Dạng tổng quát: $\lim_{x \to 0} \frac{a_1 x - \sin(b_1 x) + c_1 \sin^2 x}{a_2 x + b_2 \arcsin^2 x + c_2 x^2}$ (với $a_1 \ne b_1$, $a_2 \ne 0$, và $(a_1 - b_1)$ chia hết hoặc rút gọn đẹp với $a_2$); hoặc $\lim_{x \to 0} \frac{\ln(1 + \tan^{2k} x)}{x^k \sin^k x}$ ($k \in \{1, 2\}$); hoặc $\lim_{x \to 0} \frac{p^x - q^x}{x^2 + ax}$ ($p > q \ge 2$).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Khi $x \to -\infty$, rút $x$ ra khỏi $\sqrt{x^2}$ quên dấu trừ nên tính $L_2 = -L_1$ thay vì $-\infty$.

  2. Quên hệ số $2$ ở mẫu khi nhân liên hợp $\sqrt{x^2 + bx} - x \approx \frac{b}{2}$ (ra $b$ thay vì $\frac{b}{2}$).

  3. Nhầm dấu trừ trong $\ln\frac{p}{q}$ thành $\ln\frac{q}{p}$, hoặc bỏ sót dấu trừ của $a_1 - b_1$ (ra $1$ thay vì $-1$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 7 (Trang 4):** Tìm các giới hạn $L_1 = \lim_{x \to +\infty}\left(x - \sqrt{x^2 - 2x}\right)$ và $L_2 = \lim_{x \to -\infty}\left(x - \sqrt{x^2 - 2x}\right)$

    * A. $L_1 = \frac{1}{2}, L_2 = 0$.

    * B. $L_1 = +\infty, L_2 = \frac{3}{2}$.

    * C. $L_1 = 1, L_2 = -\infty$.

    * D. $L_1 = 1, L_2 = \frac{1}{2}$.

    * *Đáp án đúng (kiểm chứng):* **C**.

  * **Câu 17 (Trang 5):** Tìm giới hạn $\lim_{x \to 0} \frac{\ln(1 + \tan^4 x)}{x^2 \sin^2 x}$

    * A. $1$.

    * B. $2$.

    * C. $3$.

    * D. $+\infty$.

    * *Đáp án đúng (kiểm chứng):* **A**.

### Dạng 1.3: Giới hạn dạng vô định mũ $1^\infty$ (số $e$)

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Áp dụng công thức $\lim [u(x)]^{v(x)} = e^{\lim [u(x) - 1] v(x)}$ với $u(x) \to 1$, $v(x) \to \infty$.

  * **Mẫu 1 (Phân thức tại** $\pm\infty$**):**
    

    $$
    \lim_{x \to \pm\infty} \left(\frac{ax^2 + b_1 x + c_1}{ax^2 + b_2 x + c_2}\right)^{kx} = e^{\frac{k(b_1 - b_2)}{a}} \quad \text{hoặc} \quad \lim_{x \to \infty} \left(\frac{ax + b_1}{ax + b_2}\right)^{kx} = e^{\frac{k(b_1 - b_2)}{a}}
    $$

    
    Ràng buộc: $a \in \{1, 2, 3\}$, $b_1 \ne b_2$, chọn $k(b_1 - b_2)$ chia hết cho $a$ (hoặc tạo phân số tối giản nhỏ).

  * **Mẫu 2 (Lượng giác tại** $x \to 0$**):**
    

    $$
    \lim_{x \to 0} (1 + a\sin bx)^{\frac{c}{x}} = e^{abc}, \quad \lim_{x \to 0} (\cos ax)^{\frac{b}{x^2}} = e^{-\frac{a^2 b}{2}}, \quad \lim_{x \to 0} (\cos ax)^{\cot^2 bx} = e^{-\frac{a^2}{2b^2}}, \quad \lim_{x \to 0} (\cos x + a\sin x)^{\cot bx} = e^{\frac{a}{b}}
    $$

    
    Ràng buộc: $a, b, c \in \mathbb{Z}^*$, $|a|, |b| \le 4$ để số mũ của $e$ là số nguyên hoặc bán nguyên ($\pm \frac{1}{2}, \pm \frac{1}{3}, \pm \frac{1}{4}$).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Quên dấu trừ trong $\cos ax - 1 \sim -\frac{a^2 x^2}{2}$ (ra $e^{+\frac{a^2 b}{2}}$ thay vì $e^{-\frac{a^2 b}{2}}$).

  2. Quên chia $2$ trong công thức $1 - \cos u \sim \frac{u^2}{2}$ (ra $e^{-a^2 b}$ thay vì $e^{-\frac{a^2 b}{2}}$).

  3. Lấy nhầm hệ số tự do $(c_1 - c_2)$ thay vì hệ số bậc $1$ $(b_1 - b_2)$, hoặc tính trực tiếp $1^\infty = 1$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 10 (Trang 4):** Tìm giới hạn $\lim_{x \to \pm\infty} \left(\frac{x^2 - 2x + 1}{x^2 + 4x + 5}\right)^x$

    * A. $e^3$.

    * B. $e^4$.

    * C. $1$.

    * D. $e^{-6}$.

    * *Đáp án đúng (kiểm chứng):* **D**.

  * **Câu 13 (Trang 4):** Tìm giới hạn $\lim_{x \to 0} (\cos 3x)^{\frac{2}{x^2}}$

    * A. $e^{-9}$.

    * B. $\frac{1}{\sqrt{e}}$.

    * C. $e^4$.

    * D. $\sqrt[4]{e}$.

    * *Đáp án đúng (kiểm chứng):* **A**.

### Dạng 1.4: Tính giới hạn bằng quy tắc L'Hôpital (dạng $\frac{0}{0}, \frac{\infty}{\infty}, 1^\infty$ bậc cao)

* **Mức độ:** Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Mẫu 1 (Căn bậc cao tại** $x_0$**):**
    

    $$
    \lim_{x \to 1} \frac{\sqrt[m]{x} - 1}{\sqrt[n]{x} - 1} = \frac{n}{m}, \qquad \lim_{x \to 0} \frac{\sqrt[m]{a^m + px} - a}{\sqrt[n]{b^n + qx} - b} = \frac{p n b^{n-1}}{q m a^{m-1}}
    $$

    
    với $m, n \in \mathbb{Z}, m, n \ge 2$ (hoặc năm hiện hành như $2024, 2025$); $a, b \in \{1, 2, 3\}$.

  * **Mẫu 2 (Khử vô định cấp 2 bằng L'Hôpital 2 lần hoặc khai triển Taylor):**
    

    $$
    \lim_{x \to 0} \frac{x^2}{\sqrt[n]{1 + nx} - 1 - x} = -\frac{2}{n-1}, \qquad \lim_{x \to x_0} \frac{\sqrt[3]{x - c} + a}{x^3 + a^3}
    $$

    
    với $c = x_0 + a^3$ (ví dụ $x_0 = -2, a = 2 \Rightarrow c = 6$).

  * **Mẫu 3 (Lũy thừa mũ lượng giác cần L'Hôpital ở số mũ):** $\lim_{x \to 0} \left(\frac{\tan x}{x}\right)^{\frac{1}{x^k}}$ ($k \in \{1, 2\}$), $\lim_{x \to 0^+} (\cos ax + bx^2)^{\cot^3 x}$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Đảo ngược phân số $\frac{m}{n}$ thay vì $\frac{n}{m}$ khi đạo hàm $\sqrt[m]{x}$ và $\sqrt[n]{x}$.

  2. Sai dấu ở phép đạo hàm cấp 2 (ra $+\frac{2}{5}$ thay vì $-\frac{2}{5}$ hoặc $-\frac{1}{144}$ thay vì $\frac{1}{144}$).

  3. Quên nhân đạo hàm hàm hợp $u'(x)$ (như thiếu hệ số $p, q$ hoặc thiếu $3x^2$ ở mẫu $x^3 + 8$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 41 (Trang 7):** Tìm giới hạn $\lim_{x \to 1} \frac{\sqrt[2024]{x} - 1}{\sqrt[2025]{x} - 1}$

    * A. $\frac{2024}{2025}$.

    * B. $\frac{2025}{2024}$.

    * C. $0$.

    * D. $+\infty$.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Câu 46 (Trang 7):** Tính giới hạn $\lim_{x \to -2} \frac{\sqrt[3]{x - 6} + 2}{x^3 + 8}$.

    * A. $-\frac{1}{144}$.

    * B. $\frac{1}{144}$.

    * C. $\frac{1}{36}$.

    * D. $-\frac{1}{36}$.

    * *Đáp án đúng (kiểm chứng):* **B**.

### Dạng 1.5: Tìm tham số $m$ để hàm số liên tục tại một điểm $x_0$

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Hàm cho bởi 2 nhánh tại điểm $x_0 \in \{0, 1, 2, \pi\}$:
    

    $$
    f(x) = \begin{cases} g(x), & \text{nếu } x \ne x_0 \text{ (hoặc } x < x_0\text{)} \\ am + b \text{ (hoặc } h(x, m)\text{)}, & \text{nếu } x = x_0 \text{ (hoặc } x \ge x_0\text{)} \end{cases}
    $$

  * **Trường hợp 1 (Tồn tại** $m$**):** Giới hạn $L = \lim_{x \to x_0} g(x)$ hữu hạn (dùng VCB tương đương hoặc L'Hôpital 2 lần như $\frac{e^{kx} - kx - 1}{\sin^2 x} \to \frac{k^2}{2}$, $\frac{\ln(1+x)-x}{\sin^2 x} \to -\frac{1}{2}$, $\frac{e^{-kx}+e^{kx}-2}{2x^2} \to \frac{k^2}{2}$). Giải $am + b = L \Rightarrow m = \frac{L - b}{a}$. Ràng buộc $(L - b)$ chia hết cho $a$ để $m \in \mathbb{Z}$ (hoặc dạng $\pm \pi + c$).

  * **Trường hợp 2 (Không tồn tại** $m$**):** Nhánh $g(x)$ có giới hạn vô cực ($\frac{\cos x}{x}$ tại $x=0$) hoặc hai giới hạn trái/phải khác nhau ($\arctan\frac{1}{x - x_0}$ tại $x = x_0$, với $L^+ = \frac{\pi}{2} \ne -\frac{\pi}{2} = L^-$).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Kết luận ngay $m = L$ mà quên giải phương trình $am + b = L$ (hoặc $1 + 2m = L$).

  2. Không kiểm tra giới hạn trái/phải của $\arctan\frac{1}{x - x_0}$, tưởng $\lim = \frac{\pi}{2}$ rồi giải ra giá trị $m$ cụ thể thay vì chọn "Không tồn tại $m$".

  3. Tính sai giới hạn $\lim_{x \to 0} \frac{e^{kx} - kx - 1}{\sin^2 x}$ (nhầm ra $k^2$ thay vì $\frac{k^2}{2}$, quên mẫu $2!$ trong khai triển Taylor).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 30 (Trang 6):** Xác định $m$ để hàm số $f(x) = \begin{cases} \dfrac{x\sin x + 2\tan^2 x}{x^2}, & \text{nếu } x < 0 \\ \cos^2 x + 2m, & \text{nếu } x \ge 0 \end{cases}$ liên tục tại $x = 0$.

    * A. $m = 0$.

    * B. $m = 1$.

    * C. $m = 2$.

    * D. $m = 3$.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Câu 32 (Trang 6):** Tìm $m$ để hàm số $f(x) = \begin{cases} \arctan\dfrac{1}{x - 2}, & \text{nếu } x \ne 2 \\ 1 + 2m, & \text{nếu } x = 2 \end{cases}$ liên tục tại $x = 2$.

    * A. $m = 1$.

    * B. $m = 2$.

    * C. $m = 3$.

    * D. Không tồn tại $m$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 1.6: Đạo hàm và vi phân cấp 1, cấp 2 của hàm một biến

* **Mức độ:** Nhận biết / Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu (1 câu cấp 1, 1 câu cấp 2).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Cấp 1 (Đạo hàm thương, hàm hợp, hàm mũ-lũy thừa** $u(x)^{v(x)}$**):**

    * $y = \frac{e^{ax}}{\sin bx}$, $y = (ax + b)^x$ hoặc $y = (ax)^x$ ($a \in \{1, 2, 3, 4\}$), $y = \arctan\left(\frac{\ln x}{a}\right)$ ($a \in \{2, 3, 4\}$).

    * Công thức: $\mathrm{d}y = y'(x)\,\mathrm{d}x$; với $y = u^v$ dùng lấy logarit $\ln y = v\ln u \Rightarrow y' = u^v\left(v'\ln u + v\frac{u'}{u}\right)$.

  * **Cấp 2 (Vi phân cấp 2** $\mathrm{d}^2 y = y''(x)\,\mathrm{d}x^2$**):**

    * $y = \ln(a + bx^2)$ hoặc $y = \arctan(ax^2)$ với $a, b \in \{1, 2, 3\}$ để mẫu $(a + bx^2)^2$ hoặc $(1 + a^2 x^4)^2$ gọn.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Với $y = (ax)^x$: quên nhân lại thừa số $(ax)^x$ ở ngoài; hoặc đạo hàm $\ln(ax)$ ra $\frac{a}{x}$ thay vì $\frac{1}{x}$ (dẫn tới $\ln(ax) + a$ thay vì $\ln(ax) + 1$).

  2. Với đạo hàm thương $\left(\frac{u}{v}\right)'$: nhầm dấu trừ thành dấu cộng ($u'v + uv'$) hoặc đảo thứ tự ($uv' - u'v$).

  3. Với vi phân cấp 2 của $\ln(1 + x^2)$ hay $\arctan(x^2)$: sai dấu hạng tử bậc cao trên tử (nhầm $2x^2 - 2$ thay vì $2 - 2x^2$, hoặc quên nhân hệ số của đạo hàm mẫu).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 37 (Trang 7):** Tính vi phân của hàm $y = (3x)^x$.

    * A. $\mathrm{d}y = (3x)^x(\ln 3x + 3)\,\mathrm{d}x$.

    * B. $\mathrm{d}y = (\ln 3x + 1)\,\mathrm{d}x$.

    * C. $\mathrm{d}y = (3x)^x(\ln 3x + 1)\,\mathrm{d}x$.

    * D. $\mathrm{d}y = (\ln 3x + 3)\,\mathrm{d}x$.

    * *Đáp án đúng (kiểm chứng):* **C**.

  * **Câu 39 (Trang 7):** Tính vi phân cấp 2 của hàm $y = \ln(1 + x^2)$.

    * A. $\mathrm{d}^2 y = \frac{2x^2 - 2}{(1 + x^2)^2}\mathrm{d}x^2$.

    * B. $\mathrm{d}^2 y = \frac{2x^2 + 2}{(1 + x^2)^2}\mathrm{d}x^2$.

    * C. $\mathrm{d}^2 y = \frac{2 - 2x^2}{(1 + x^2)^2}\mathrm{d}x^2$.

    * D. $\mathrm{d}^2 y = -\frac{2x^2 + 2}{(1 + x^2)^2}\mathrm{d}x^2$.

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng 1.7: Tích phân bất định cơ bản, đổi biến tuyến tính và phân thức hữu tỉ bậc hai

* **Mức độ:** Nhận biết.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Đổi biến tuyến tính** $ax + b$**:**
    

    $$
    \int \frac{\mathrm{d}x}{ax + b} = \frac{\ln|ax + b|}{a} + C, \quad \int \sin(ax + b)\,\mathrm{d}x = -\frac{\cos(ax + b)}{a} + C, \quad \int p^{ax + b}\,\mathrm{d}x = \frac{p^{ax + b}}{a\ln p} + C
    $$

    
    với $a \in \{2, 3, 4, 5, 7\}$, $b \in \mathbb{Z}$, $p \in \{2, 3, 5, 7, e\}$.

  * **Phân thức bậc 2 có 2 nghiệm thực phân biệt** $x_1 < x_2$ **nguyên:**
    

    $$
    \int \frac{\mathrm{d}x}{(x - x_1)(x - x_2)} = \frac{1}{x_2 - x_1}\ln\left|\frac{x - x_2}{x - x_1}\right| + C
    $$

    
    Ràng buộc: $x_1, x_2 \in [-4; 4] \cap \mathbb{Z}$, $x_1 \ne x_2$ để mẫu $x^2 + bx + c$ có hệ số nguyên nhỏ.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Thiếu dấu giá trị tuyệt đối trong $\ln|ax + b|$ hoặc $\ln\left|\frac{x - x_2}{x - x_1}\right|$.

  2. Quên chia hệ số $a$ (đổi biến tuyến tính), quên chia $\ln p$ (nguyên hàm $p^x$), hoặc quên hệ số $\frac{1}{x_2 - x_1}$.

  3. Nhầm dấu nguyên hàm lượng giác ($\int \sin u\,\mathrm{d}u = +\cos u$) hoặc đảo ngược tử/mẫu trong logarit.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 56 (Trang 8):** Tính $I = \int \frac{\mathrm{d}x}{4x - 1}$.

    * A. $I = \frac{\ln|4x - 1|}{4} + C$.

    * B. $I = \frac{\ln(4x - 1)}{4} + C$.

    * C. $I = \ln(4x - 2) + C$.

    * D. $I = \ln(4x - 1) + C$.

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Câu 63 (Trang 9):** Tính $I = \int \frac{\mathrm{d}x}{x^2 + x - 2}$.

    * A. $I = \frac{1}{3}\ln\left|\frac{x - 1}{x + 2}\right| + C$.

    * B. $I = \ln\left|\frac{x - 1}{x + 2}\right| + C$.

    * C. $I = \ln\frac{x - 1}{x + 2} + C$.

    * D. $I = \ln\frac{x + 2}{x - 1} + C$.

    * *Đáp án đúng (kiểm chứng):* **A**.

### Dạng 1.8: Tích phân bất định bằng phương pháp đổi biến phi tuyến và tích phân từng phần

* **Mức độ:** Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Từng phần chuẩn:** $\int \frac{\ln x}{x^n}\,\mathrm{d}x$ ($n \in \{2, 3, 4\}$), $\int \sin x \cos x e^{\sin x}\,\mathrm{d}x$ (đổi biến $t = \sin x$ rồi từng phần $\int t e^t\,\mathrm{d}t$).

    * Công thức tổng quát: $\int \frac{\ln x}{x^n}\,\mathrm{d}x = -\frac{(n-1)\ln x + 1}{(n-1)^2 x^{n-1}} + C$.

  * **Đổi biến đưa về dạng** $\int \frac{\mathrm{d}t}{\sqrt{t^2 + a^2}} = \ln\left(t + \sqrt{t^2 + a^2}\right) + C$ **hoặc** $\arctan$**:**

    * $\int \frac{k e^x}{\sqrt{e^{2x} + 2b e^x + c}}\,\mathrm{d}x$ (chọn $c > b^2$ để $(e^x + b)^2 + (c - b^2)$ dương); $\int \frac{\sin x\,\mathrm{d}x}{\sqrt{\cos^2 x + a^2}}$; $\int \frac{\mathrm{d}x}{\sqrt{x}(x + a^2)} = \frac{2}{a}\arctan\frac{\sqrt{x}}{a} + C$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Sai dấu trong công thức tích phân từng phần $uv - \int v\,\mathrm{d}u$ (ra $-\frac{2\ln x - 1}{4x^2}$ thay vì $-\frac{2\ln x + 1}{4x^2}$; hoặc $(\sin x + 1)e^{\sin x}$ thay vì $(\sin x - 1)e^{\sin x}$).

  2. Quên hệ số $2$ khi đặt $t = \sqrt{x} \Rightarrow \mathrm{d}x = 2t\,\mathrm{d}t$ (ra $\arctan\sqrt{x}$ thay vì $2\arctan\sqrt{x}$).

  3. Quên dấu trừ khi $\mathrm{d}(\cos x) = -\sin x\,\mathrm{d}x$ hoặc nhầm công thức $\ln(t + \sqrt{t^2 + a^2})$ thành $\arcsin$ / $\arctan$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 67 (Trang 9–10):** Tính $I = \int \frac{\ln x}{x^3}\,\mathrm{d}x$.

    * A. $I = -\frac{2\ln x - 1}{4x^2} + C$.

    * B. $I = -\frac{2\ln x + 1}{x^2} + C$.

    * C. $I = \frac{2\ln x + 1}{4x^2} + C$.

    * D. $I = -\frac{2\ln x + 1}{4x^2} + C$.

    * *Đáp án đúng (kiểm chứng):* **D**.

  * **Câu 68 (Trang 10):** Tính $I = \int \sin x \cos x e^{\sin x}\,\mathrm{d}x$.

    * A. $I = (\sin x + 1)e^{\sin x} + C$.

    * B. $I = \sin x e^{\sin x} + C$.

    * C. $I = \frac{\sin 2x e^{\sin x}}{2} + C$.

    * D. $I = (\sin x - 1)e^{\sin x} + C$.

    * *Đáp án đúng (kiểm chứng):* **D**.

## CHƯƠNG 2: HÀM NHIỀU BIẾN

*(Phạm vi PDF: Trang 10–15. Tự luận: Bài 1–4. Trắc nghiệm: Câu 1–26).*

### Dạng 2.1: Đạo hàm riêng cấp 1 và Vi phân toàn phần (tổng quát và tại một điểm)

* **Mức độ:** Nhận biết.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Hàm 2 biến hoặc 3 biến sơ cấp: đa thức, hàm mũ $a^y, e^{ax}$, logarit $\ln\sqrt{ax + by}$, lượng giác ngược $\arctan(ax + by), \arctan\frac{y}{xz^k}$, hàm hợp $\sin(x^m y^n)$.

  * Ràng buộc tham số: số mũ $m, n \in \{2, 3, 4, 5\}$, cơ số $a \in \{2, 3, 5, 7\}$.

  * Với bài tính tại điểm $M(x_0; y_0)$: chọn tọa độ đặc biệt như $(1; 0), (0; 1), (1; 2)$ để $\cos y_0, \sin y_0 \in \{0, \pm 1\}$ và kết quả là tổ hợp tuyến tính nguyên của $\mathrm{d}x, \mathrm{d}y$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Đạo hàm $a^y$ theo $y$ bị nhầm sang công thức lũy thừa $a^{y-1}$ hoặc $a^y \ln y$ thay vì $a^y \ln a$.

  2. Quên nhân hệ số biến còn lại khi đạo hàm hàm hợp (ví dụ đạo hàm $\sin(x^3 y^5)$ theo $x$ thiếu $y^5$, chỉ ghi $3x^2 \cos(x^3 y^5)$).

  3. Quên hệ số $\frac{1}{2}$ khi đạo hàm $\ln\sqrt{x - y} = \frac{1}{2}\ln(x - y)$, hoặc sai dấu ở $z'_y$ khi có $(x - y)$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 4 (Trang 13):** Tìm vi phân toàn phần của hàm số $z = x^2 + 2xy + \sin(x^3 y^5)$.

    * A. $\mathrm{d}z = [4x + 3x^2\cos(x^3 y^5)]\,\mathrm{d}x + [2x + 5x^3 y^4\cos(x^3 y^5)]\,\mathrm{d}y$.

    * B. $\mathrm{d}z = [2x + 2xy + 3x^2\cos(x^3 y^5)]\,\mathrm{d}x + [2x + 5x^3 y^4\cos(x^3 y^5)]\,\mathrm{d}y$.

    * C. $\mathrm{d}z = [2x + 2y + 3x^2\cos(x^3 y^5)]\,\mathrm{d}x + [2x + 5y^4\cos(x^3 y^5)]\,\mathrm{d}y$.

    * D. $\mathrm{d}z = [2x + 2y + 3x^2 y^5\cos(x^3 y^5)]\,\mathrm{d}x + [2x + 5x^3 y^4\cos(x^3 y^5)]\,\mathrm{d}y$.

    * *Đáp án đúng (kiểm chứng):* **D**.

  * **Câu 8 (Trang 13):** Vi phân toàn phần của hàm số $f(x, y) = x^2 + x\cos y$ tại điểm $(1; 0)$ là

    * A. $2\mathrm{d}x - \mathrm{d}y$.

    * B. $2x\mathrm{d}x - x\sin y\,\mathrm{d}y$.

    * C. $2$.

    * D. $3\mathrm{d}x$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 2.2: Đạo hàm riêng cấp 2 và Vi phân cấp 2

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Công thức vi phân cấp 2: $\mathrm{d}^2 z = z''_{xx}\,\mathrm{d}x^2 + 2z''_{xy}\,\mathrm{d}x\mathrm{d}y + z''_{yy}\,\mathrm{d}y^2$.

  * Mẫu hàm đa thức/logarit: $z = ax^3 + by^2 + cxy$, $z = ay\ln x$, $f(x, y) = \ln\sqrt{x^2 + y^2}$ tính $f''_{xx}(x_0; y_0)$.

  * Ràng buộc: $a, b, c \in \mathbb{Z}^*$, $|a|, |b|, |c| \le 5$; với $\ln\sqrt{x^2 + y^2}$ chọn $(x_0; y_0)$ nguyên sao cho $x_0^2 + y_0^2$ gọn (ví dụ $(1; 2) \Rightarrow (x_0^2 + y_0^2)^2 = 25$).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. **Lỗi kinh điển:** Quên nhân hệ số $2$ trước số hạng hỗn hợp $z''_{xy}\,\mathrm{d}x\mathrm{d}y$ (ví dụ ghi $-4\mathrm{d}x\mathrm{d}y$ thay vì $-8\mathrm{d}x\mathrm{d}y$).

  2. Sai dấu ở $z''_{xx}$ khi đạo hàm $\frac{y}{x}$ (ra $+\frac{y}{x^2}$ thay vì $-\frac{y}{x^2}$).

  3. Tính sai $z''_{yy}$ của $y\ln x$ (nhầm vẫn còn $\frac{1}{x}\mathrm{d}y^2$ thay vì bằng $0$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 5 (Trang 13):** Tìm vi phân cấp hai của hàm số $z = x^3 + y^2 - 4xy$.

    * A. $\mathrm{d}^2 z = 6x\mathrm{d}x^2 - 8\mathrm{d}x\mathrm{d}y + 2\mathrm{d}y^2$.

    * B. $\mathrm{d}^2 z = 6x\mathrm{d}x^2 - 4\mathrm{d}x\mathrm{d}y + 2\mathrm{d}y^2$.

    * C. $\mathrm{d}^2 z = 6x\mathrm{d}x^2 + 8\mathrm{d}x\mathrm{d}y + 2\mathrm{d}y^2$.

    * D. $\mathrm{d}^2 z = 6x\mathrm{d}x^2 + 4\mathrm{d}x\mathrm{d}y + 2\mathrm{d}y^2$.

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Câu 11 (Trang 14):** Cho hàm số $f(x, y) = \ln\sqrt{x^2 + y^2}$.

    * A. $f''_{xx}(1; 2) = \frac{8}{9}$.

    * B. $f''_{xx}(1; 2) = -\frac{5}{6}$.

    * C. $f''_{xx}(1; 2) = \frac{3}{25}$.

    * D. $f''_{xx}(1; 2) = -\frac{4}{5}$.

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng 2.3: Đạo hàm riêng của hàm ẩn $z = z(x, y)$ xác định bởi $F(x, y, z) = 0$

* **Mức độ:** Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Công thức: $z'_x = -\frac{F'_x}{F'_z}$, $z'_y = -\frac{F'_y}{F'_z}$ (với $F'_z \ne 0$).

  * Các hệ thức phổ biến trong PDF (cả tự luận Bài 2 và trắc nghiệm):

    * $z - y e^{\frac{z}{x}} = 0$ hoặc $z - y e^{\frac{x}{z}} = 0$.

    * $ax + by + cz = e^{xyz}$, $x^3 + y^3 + z^3 = 3xyz$, $\arctan z + z^2 = e^{xy}$.

  * Ràng buộc: Chọn hệ số nguyên nhỏ ($a, b, c \in \{1, 2, 3\}$) để phân thức sau quy đồng rút gọn sạch.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Quên dấu trừ trong công thức $z'_x = -\frac{F'_x}{F'_z}$ (đổi dấu mẫu hoặc tử).

  2. Đạo hàm $\frac{z}{x}$ theo $x$ quên dấu trừ (nhầm $\left(\frac{z}{x}\right)'_x = \frac{z}{x^2}$ thay vì $-\frac{z}{x^2}$).

  3. Nhầm lẫn $F'_x$ với $F'_y$ hoặc quên giữ nguyên $z$ khi tính $F'_x$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 12 (Trang 14):** Cho hàm ẩn hai biến $z = z(x; y)$ xác định bởi $z - ye^{\frac{z}{x}} = 0$. Đạo hàm riêng của $z(x; y)$ theo biến $x$ bằng

    * A. $\frac{xy e^{\frac{z}{x}}}{x^2 + xye^{\frac{z}{x}}}$.

    * B. $\frac{e^{\frac{z}{x}}}{x^2 - xye^{\frac{z}{x}}}$.

    * C. $\frac{yz e^{\frac{z}{x}}}{xye^{\frac{z}{x}} - x^2}$.

    * D. $\frac{x}{x^2 + xye^{\frac{z}{x}}}$.

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng 2.4: Tìm điểm dừng và Cực trị tự do của hàm hai biến

* **Mức độ:** Thông hiểu / Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 3 câu (1 câu tìm điểm dừng/nhận biết bậc 2, 2 câu xét cực trị bậc 3–4 hoặc lượng giác).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Hệ phương trình điểm dừng: $\begin{cases} f'_x(x, y) = 0 \\ f'_y(x, y) = 0 \end{cases}$; xét $A = f''_{xx}, B = f''_{xy}, C = f''_{yy}$ và $\Delta = AC - B^2$ (hoặc $B^2 - AC$).

  * **Mẫu 1 (Bậc 2 — Thông hiểu):** $f(x, y) = ax^2 + bxy + cy^2 + dx + ey + f_0$ với $4ac - b^2 \ne 0$; chọn nghiệm $(x_0; y_0) \in \mathbb{Z}^2$.

  * **Mẫu 2 (Bậc 3/4 tách biến hoặc đối xứng — Vận dụng):**

    * $f(x, y) = x^3 + y^3 + 3kxy$ ($k \in \mathbb{Z}^*$): điểm dừng $(0; 0)$ (yên ngựa) và $(-k; -k)$ (cực trị).

    * $f(x, y) = x^3 + 3xy^2 - 3(a^2+b^2)x - 6aby$ với $a > b > 0$ nguyên (như $a=3, b=1 \Rightarrow -30x - 18y$): cực tiểu tại $(a; b)$.

    * $f(x, y) = x^4 - 2a^2 x^2 + y^2 + c$ ($a \in \{1, 2, 3\}$): 3 điểm dừng $(0;0)$ (yên ngựa) và $(\pm a; 0)$ (cực tiểu).

    * $f(x, y) = x^4 - y^4 - 4a^3 x + 4b^3 y$: có 1 điểm dừng $(a; b)$ nhưng $\Delta = (12a^2)(-12b^2) < 0 \Rightarrow$ không có cực trị.

    * $f(x, y) = x^p y^q (1 - x - y)$ ($x, y > 0$): cực đại tại $\left(\frac{p}{p+q+1}; \frac{q}{p+q+1}\right)$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Nhầm dấu tiêu chuẩn cực đại/cực tiểu: thấy $A > 0$ lại kết luận cực đại (hoặc ngược lại).

  2. Không kiểm tra $\Delta = AC - B^2 > 0$, thấy điểm dừng yên ngựa ($\Delta < 0$) vẫn kết luận là cực trị.

  3. Giải thiếu nghiệm của hệ điểm dừng (ví dụ $x^3 + y^3 - 12x - 3y$ có $2 \times 2 = 4$ điểm dừng nhưng chỉ đếm 2 điểm).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 9 (Trang 13):** Các điểm dừng của hàm số $f(x, y) = x^3 + 6xy + y^3$ là

    * A. $M_1(0; 0)$ và $M_2(-1; 2)$.

    * B. $M_1(0; 0)$ và $M_2(-2; -2)$.

    * C. $M_1(1; 1)$ và $M_2(2; 2)$.

    * D. $M_1(1; -1)$ và $M_2(-1; 2)$.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Câu 13 (Trang 14):** Cho hàm số $f(x, y) = x^3 + 3xy^2 - 30x - 18y, (x \ge 0, y \ge 0)$. Điểm cực tiểu $M(x_0; y_0)$ của hàm số có $x_0 - y_0$ bằng

    * A. $-2$.

    * B. $3$.

    * C. $-3$.

    * D. $2$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 2.5: Cực trị có điều kiện (Phương pháp nhân tử Lagrange / Thế biến)

*(Ghi chú mở rộng từ Tự luận Bài 4.3: Tìm GTLN, GTNN trên miền đóng* $D$ *là mở rộng trực tiếp của Dạng 2.4 và 2.5).*

* **Mức độ:** Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Mẫu 1 (Ràng buộc tuyến tính** $ax + by + c = 0$**, dễ giải bằng thế biến):**

    * $f(x, y) = \ln(x^2 - 2y)$ với $x - y - c = 0$; $f(x, y) = x^2(y - 1) - kx + c$ với $x - y + 1 = 0$.

    * Ràng buộc: Chọn hệ số sao cho sau khi thế $y = x + d$, đạo hàm $g'(x) = 0$ có nghiệm nguyên đẹp ($x \in \{-2, -1, 0, 1, 2\}$) và thỏa mãn điều kiện xác định của $\ln$.

  * **Mẫu 2 (Ràng buộc đường tròn** $x^2 + y^2 = r^2$ **với hàm mục tiêu tuyến tính** $f(x, y) = ax + by$**):**

    * Chọn bộ số Pythagoras $(a, b, c)$ như $(3, 4, 5)$, $(5, 12, 13)$ và $r = 1$ (hoặc $r = c$) để điểm cực đại $\left(\frac{ar}{c}; \frac{br}{c}\right)$ và cực tiểu $\left(-\frac{ar}{c}; -\frac{br}{c}\right)$ là phân số gọn hoặc số nguyên.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Đảo ngược vai trò cực đại và cực tiểu giữa 2 điểm dừng tìm được.

  2. Kết luận cả hai điểm dừng đều là cực đại hoặc đều là cực tiểu.

  3. Quên kiểm tra điều kiện miền xác định (ví dụ $\ln(x^2 - 2y)$) hoặc tính sai dấu $\mathrm{d}^2 L$ khi xét dấu theo nhân tử $\lambda$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 17 (Trang 14):** Tìm cực trị của hàm số $f(x, y) = \ln(x^2 - 2y)$ với điều kiện $x - y - 2 = 0$. Hãy chọn khẳng định đúng.

    * A. Hàm $f$ đạt cực đại tại $(1; -1)$.

    * B. Hàm $f$ đạt cực tiểu tại $(1; -1)$.

    * C. Hàm $f$ có 2 cực trị.

    * D. Hàm $f$ không có cực trị.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Câu 20 (Trang 15):** Tìm cực trị của hàm số $f(x, y) = 3x + 4y$ với điều kiện $x^2 + y^2 = 1$. Hãy chọn khẳng định đúng.

    * A. Hàm $f$ đạt cực tiểu tại $\left(\frac{3}{5}; \frac{4}{5}\right)$ và cực đại tại $\left(-\frac{3}{5}; -\frac{4}{5}\right)$.

    * B. Hàm $f$ đạt cực đại tại $\left(\frac{3}{5}; \frac{4}{5}\right)$ và tại $\left(-\frac{3}{5}; -\frac{4}{5}\right)$.

    * C. Hàm $f$ đạt cực đại tại $\left(\frac{3}{5}; \frac{4}{5}\right)$ và cực tiểu tại $\left(-\frac{3}{5}; -\frac{4}{5}\right)$.

    * D. Hàm $f$ đạt cực tiểu tại $\left(\frac{3}{5}; \frac{4}{5}\right)$ và tại $\left(-\frac{3}{5}; -\frac{4}{5}\right)$.

    * *Đáp án đúng (kiểm chứng):* **C**.

## CHƯƠNG 3: PHƯƠNG TRÌNH VI PHÂN

*(Phạm vi PDF: Trang 16–19. Tự luận: Bài 1–6. Trắc nghiệm: Câu 1–25).*

### Dạng 3.1: Phương trình vi phân cấp 1 tách biến

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Dạng chuẩn: $f_1(x)g_1(y)\,\mathrm{d}x + f_2(x)g_2(y)\,\mathrm{d}y = 0 \Leftrightarrow \frac{f_1(x)}{f_2(x)}\mathrm{d}x + \frac{g_2(y)}{g_1(y)}\mathrm{d}y = 0$.

  * Các họ dễ sinh tự động:

    * $\frac{\mathrm{d}x}{a^2 + x^2} + \frac{\mathrm{d}y}{\sqrt{b^2 - y^2}} = 0$ ($a, b \in \{1, 2\}$).

    * $x(y^2 + a)\,\mathrm{d}x = y(x^2 + b)\,\mathrm{d}y$ ($a, b \in \{1, 2, 3\}$) $\Rightarrow y^2 = C(x^2 + b) - a$.

    * $y' = e^{ax + by} + e^{ax - by}$ kèm điều kiện đầu $y(0) = 0$.

    * $\frac{\mathrm{d}x}{x(y - a)} + \frac{\mathrm{d}y}{y(x + b)} = 0$ kèm $y(x_0) = y_0$ nguyên.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Sai quy tắc khử $\ln$: chuyển $\ln(y^2 + 1) = \ln(x^2 + 1) + C$ thành $y^2 + 1 = (x^2 + 1) + C$ thay vì $C(x^2 + 1)$.

  2. Khử $\arcsin$ sai vị trí hằng số $C$: viết $y = C - \sin(\arctan x)$ thay vì $y = \sin(C - \arctan x)$.

  3. Đổi vai trò $x$ và $y$ trong công thức nghiệm hoặc tính sai hằng số $C$ khi thay điều kiện đầu $y(x_0) = y_0$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 2 (Trang 17):** Phương trình vi phân $x(y^2 + 1)\,\mathrm{d}x = y(x^2 + 1)\,\mathrm{d}y$ có nghiệm tổng quát là

    * A. $(x^2 + 1)(y^2 + 1) = C$.

    * B. $(x^2 + 1) + (y^2 + 1) = C$.

    * C. $(y^2 + 1) = (x^2 + 1) + C$.

    * D. $y^2 = C(x^2 + 1) - 1$.

    * *Đáp án đúng (kiểm chứng):* **D**.

  * **Câu 4 (Trang 17):** Phương trình vi phân $y' = e^{x+y} + e^{x-y}$ với điều kiện $y(0) = 0$ có nghiệm là

    * A. $e^y = \tan\left(x + \frac{\pi}{4}\right)$.

    * B. $e^x = \tan\left(y + \frac{\pi}{4}\right)$.

    * C. $e^y = \tan\left(e^x + \frac{\pi}{4} - 1\right)$.

    * D. $e^x = \tan\left(e^y + \frac{\pi}{4} - 1\right)$.

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng 3.2: Phương trình vi phân cấp 1 đẳng cấp

* **Mức độ:** Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Dạng chuẩn: $y' = f\left(\frac{y}{x}\right)$, đặt $u = \frac{y}{x} \Rightarrow y' = u + xu' \Rightarrow \frac{\mathrm{d}u}{f(u) - u} = \frac{\mathrm{d}x}{x}$.

  * Các họ hàm $f(u)$ tích phân sơ cấp gọn:

    * $xy' = y + ax \Rightarrow y = x(a\ln|x| + C)$ kèm $y(1) = y_0$.

    * $xy' = 2y - a\sqrt{xy}$ ($a \in \{1, 2, 3\}$) $\Rightarrow \sqrt{\frac{y}{x}} - a = C\sqrt{x}$.

    * $xy' = y + x\sin\frac{y}{x}$ kèm $y(1) = \frac{\pi}{2}$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Quên nhân $x$ với hằng số $C$ khi trả biến $y = xu$ (viết $y = x\ln x + C$ thay vì $y = x(\ln x + C)$).

  2. Nhầm phép cộng với phép nhân khi khử logarit (viết $\sqrt{\frac{y}{x}} - 2 = C + \sqrt{x}$ thay vì $C\sqrt{x}$).

  3. Sai dấu hạng tử $-a$ thành $+a$ khi tích phân $\frac{\mathrm{d}t}{t - a}$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 8 (Trang 18):** Phương trình vi phân $xy' = y + x$ với điều kiện $y(1) = 2$ có nghiệm là

    * A. $y = x(\ln x + 2x)$.

    * B. $y = x\ln x + 2$.

    * C. $y = 2(\ln x + x)$.

    * D. $y = x(\ln x + 2)$.

    * *Đáp án đúng (kiểm chứng):* **D**.

  * **Câu 9 (Trang 18):** Phương trình vi phân $xy' = 2y - 2\sqrt{xy}$ có nghiệm tổng quát là

    * A. $\sqrt{\frac{y}{x}} - 2 = C + \sqrt{x}$.

    * B. $\sqrt{\frac{y}{x}} + 2 = C - \sqrt{x}$.

    * C. $\sqrt{\frac{y}{x}} - 2 = C\sqrt{x}$.

    * D. $\sqrt{\frac{y}{x}} + 2 = C\sqrt{x}$.

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng 3.3: Phương trình vi phân toàn phần

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Sinh ngược từ hàm thế $U(x, y)$ đẹp rồi lấy đạo hàm riêng $P = U'_x$, $Q = U'_y$ để đảm bảo $P'_y \equiv Q'_x$:

    * $U(x, y) = ax^m y^n + bx\sin(cy)$ hoặc $U(x, y) = e^{ax + by} + px^m + qy^n$ ($a, b, p, q \in \{1, 2, 3\}$; $m, n \in \{2, 3, 4\}$).

  * Nếu có điều kiện đầu $y(0) = 0$: hằng số $C = U(0, 0)$ (thường bằng $1$ nếu có $e^{x+y}$).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Cộng chồng chéo hạng tử hỗn hợp $2x^2 y$ hoặc $2x\sin y$ do tích phân cả $P\,\mathrm{d}x$ lẫn $Q\,\mathrm{d}y$ rồi cộng lại mà không khử phần trùng.

  2. Hoán đổi số mũ giữa $x$ và $y$ (như $y^3 + x^4$ thay vì $y^4 + x^3$).

  3. Nhầm $\int \sin y\,\mathrm{d}x$ thành $x\cos y$ hoặc quên trừ hằng số $C = U(0, 0)$ khi đưa về vế trái bằng $0$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 10 (Trang 18):** Phương trình vi phân $(2xy + \sin y)\,\mathrm{d}x + (x^2 + x\cos y)\,\mathrm{d}y = 0$ có nghiệm tổng quát là

    * A. $x^2 y + x\sin y = C$.

    * B. $x^2 y + x\cos y = C$.

    * C. $2x^2 y + x\sin y + xy = C$.

    * D. $x^2 y + 2x\sin y = C$.

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Câu 11 (Trang 18):** Phương trình vi phân $(e^{x+y} + 3x^2)\,\mathrm{d}x + (e^{x+y} + 4y^3)\,\mathrm{d}y = 0$ với điều kiện $y(0) = 0$ có nghiệm là

    * A. $y^3 + x^4 + e^{x+y} - 1 = 0$.

    * B. $y^4 + x^3 + e^{x+y} - 1 = 0$.

    * C. $y^3 - x^4 + e^{x+y} - 1 = 0$.

    * D. $y^4 - x^3 + e^{x+y} - 1 = 0$.

    * *Đáp án đúng (kiểm chứng):* **B**.

### Dạng 3.4: Phương trình vi phân tuyến tính cấp 1 và Bernoulli

* **Mức độ:** Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Tuyến tính cấp 1:** $y' + P(x)y = Q(x)$ với thừa số tích phân $\mu(x) = e^{\int P(x)\,\mathrm{d}x}$.

    * Mẫu chuẩn: $y' + \frac{n}{x}y = \frac{a}{x^n}$ ($n \in \{2, 3, 4\}$, $a \in \mathbb{Z}^*$) kèm $y(1) = 0 \Rightarrow y = \frac{a(x - 1)}{x^n}$; hoặc $xy' - y = x^2\cos x \Rightarrow y = x\sin x + Cx$.

  * **Bernoulli:** $y' + P(x)y = Q(x)y^\alpha$ ($\alpha \ne 0, 1$), đặt $z = y^{1-\alpha}$.

    * Mẫu chuẩn: $m x y' + k y = -e^{ax} x^p y^{m+1}$ với $m, k \in \{2, 3, 4\}$ để sau khi đặt $z = y^{-m}$ ra phương trình tuyến tính có thừa số tích phân là lũy thừa nguyên của $x$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Quên nhân $C$ với thừa số $e^{-\int P(x)\,\mathrm{d}x}$ (viết $+ C$ thay vì $+ Cx$).

  2. Sai dấu trong tử số $(1 - x)$ thay vì $(x - 1)$, hoặc sai bậc lũy thừa ở mẫu ($x^{n+1}$ thay vì $x^n$).

  3. Với Bernoulli: quên nhân hệ số $(1 - \alpha)$ khi biến đổi $z' = (1 - \alpha)y^{-\alpha}y'$, dẫn đến sai dấu của $e^x$ hoặc sai bậc của $x$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 14 (Trang 18):** Phương trình vi phân $y' + \frac{4}{x}y = \frac{3}{x^4}$ với điều kiện $y(1) = 0$ có nghiệm là

    * A. $y = \frac{3(x - 1)}{x^4}$.

    * B. $y = \frac{3(1 - x)}{x^4}$.

    * C. $y = \frac{3(x - 1)}{x^5}$.

    * D. $y = \frac{3(1 - x)}{x^5}$.

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Câu 13 (Trang 18):** Phương trình vi phân $4xy' + 3y = -e^x x^4 y^5$ có nghiệm tổng quát là

    * A. $y^4 = \frac{1}{x^3(C - e^{-x})}$.

    * B. $y^4 = \frac{1}{x^2(C - e^{-x})}$.

    * C. $y^4 = \frac{1}{x^3(C + e^x)}$.

    * D. $y^4 = \frac{1}{x^2(C + e^x)}$.

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng 3.5: Phương trình vi phân tuyến tính cấp 2 thuần nhất hệ số hằng

* **Mức độ:** Nhận biết / Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu (1 câu nghiệm tổng quát, 1 câu bài toán Cauchy có $y(x_0), y'(x_0)$).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Phương trình: $y'' + py' + qy = 0$, phương trình đặc trưng $k^2 + pk + q = 0$.

  * **3 trường hợp sinh ngược từ nghiệm đặc trưng:**

    1. 2 nghiệm thực phân biệt $k_1, k_2 \in [-5; 5] \cap \mathbb{Z}$ ($k_1 \ne k_2$): $y = C_1 e^{k_1 x} + C_2 e^{k_2 x}$.

    2. Nghiệm kép $k_0 \in [-4; 4] \cap \mathbb{Z}$: $y = (C_1 + C_2 x)e^{k_0 x}$.

    3. Nghiệm phức $k = \alpha \pm i\beta$ ($\alpha \in [-3; 3] \cap \mathbb{Z}$, $\beta \in \{1, 2, 3, 4\}$): $y = e^{\alpha x}(C_1\cos\beta x + C_2\sin\beta x)$.

  * **Điều kiện Cauchy:** Chọn $x_0 = 0$ (hoặc $\frac{\pi}{4}$ với $y'' + \beta^2 y = 0$), sinh ngược từ $C_1, C_2$ là số nguyên hoặc phân số mẫu nhỏ ($\le 6$).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Đổi dấu phần thực $\alpha$ (viết $e^{\alpha x}$ thay vì $e^{-\alpha x}$, hoặc $e^{3x}$ thay vì $e^{-3x}$).

  2. Hoán đổi $\alpha$ và $\beta$ trong nghiệm phức (viết $e^{\beta x}(C_1\cos\alpha x + C_2\sin\alpha x)$).

  3. Nhầm nghiệm thực phân biệt sang công thức nghiệm phức hoặc lũy thừa đa thức $C_1 x^{k_1} + C_2 x^{k_2}$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 16 (Trang 18):** Phương trình vi phân $y'' - 4y' + 3y = 0$ có nghiệm tổng quát là

    * A. $y = C_1 e^x + C_2 e^{3x}$.

    * B. $y = e^x(C_1\cos 3x + C_2\sin 3x)$.

    * C. $y = e^{3x}(C_1\cos x + C_2\sin x)$.

    * D. $y = C_1 x^3 + C_2 x$.

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Câu 18 (Trang 18):** Phương trình vi phân $y'' + 3y' = 0$ với điều kiện $y(0) = 1$ và $y'(0) = 2$ có nghiệm là

    * A. $y = \frac{1}{2}(5 - 3e^{3x})$.

    * B. $y = \frac{1}{3}(5 - 2e^{3x})$.

    * C. $y = \frac{1}{2}(5 - 3e^{-3x})$.

    * D. $y = \frac{1}{3}(5 - 2e^{-3x})$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 3.6: Phương trình vi phân tuyến tính cấp 2 không thuần nhất (Nhận dạng $y^*$ và tìm nghiệm)

* **Mức độ:** Thông hiểu / Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 2 câu (1 câu nhận dạng $y^*$ – Thông hiểu; 1 câu tìm nghiệm tổng quát/riêng – Vận dụng).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Phương trình: $y'' + py' + qy = f(x)$ với vế phải chuẩn:

    * **Dạng 1:** $f(x) = e^{\alpha x} P_n(x) \Rightarrow y^* = x^s e^{\alpha x} Q_n(x)$, trong đó $s \in \{0, 1, 2\}$ là bội của $\alpha$ trong PTĐT.

    * **Dạng 2:** $f(x) = e^{\alpha x}[P_n(x)\cos\beta x + Q_m(x)\sin\beta x] \Rightarrow y^* = x^s e^{\alpha x}[R_l(x)\cos\beta x + S_l(x)\sin\beta x]$ với $l = \max(n, m)$ và $s \in \{0, 1\}$ là bội của $\alpha \pm i\beta$ trong PTĐT.

  * **Bẫy khuyết** $y$ **hoặc hằng số tự do:** $y'' + py' + c = 0 \Leftrightarrow y'' + py' = -c$ (nhiều sinh viên nhầm $c$ là $cy$!).

  * Ràng buộc sinh bài tìm nghiệm cụ thể: chọn $f(x) = a e^{\alpha x}$ ($\alpha$ không trùng nghiệm PTĐT) hoặc $f(x) = a\sin\beta x + b\cos\beta x$ sao cho định thức hệ số bất định gọn.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Quên nhân $x^s$ khi $\alpha$ hoặc $\alpha \pm i\beta$ trùng nghiệm PTĐT (hoặc nhân thừa $x$ khi không trùng).

  2. Lấy bậc của $R_l(x), S_l(x)$ theo từng đa thức riêng lẻ hoặc lấy $\min(n, m)$ thay vì $\max(n, m)$ (ví dụ đề có $e^x\cos x + 3xe^x\sin x$ nhưng lại chỉ chọn bậc 0 cho $\cos x$).

  3. Với $y'' - 6y' + 5 = 0$: nhầm PTĐT thành $k^2 - 6k + 5 = 0$ thay vì $k^2 - 6k = 0$ với vế phải $-5$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 24 (Trang 19):** Phương trình vi phân $y'' - 2y' + 2y = e^x[(x^2 + 1)\cos x + x\sin x]$ có dạng nghiệm riêng là

    * A. $y^* = e^x[(Ax + B)\cos x + (Cx + D)\sin x]$.

    * B. $y^* = xe^x[(Ax + B)\cos x + (Cx + D)\sin x]$.

    * C. $y^* = e^x[(Ax^2 + Bx + C)\cos x + (Dx^2 + Ex + F)\sin x]$.

    * D. $y^* = xe^x[(Ax^2 + Bx + C)\cos x + (Dx^2 + Ex + F)\sin x]$.

    * *Đáp án đúng (kiểm chứng):* **D**.

  * **Câu 20 (Trang 19):** Phương trình vi phân $y'' - 4y' + 3y = e^{5x}$ với điều kiện $y(0) = 3$ và $y'(0) = 9$ có nghiệm là

    * A. $y = e^{5x} + e^{3x} + e^x$.

    * B. $y = 2e^{5x} + e^{3x} - e^x$.

    * C. $y = \frac{1}{8}(e^{5x} + 22e^{3x} + e^x)$.

    * D. $y = \frac{1}{2}(-e^{5x} + 5e^{3x} + 2e^x)$.

    * *Đáp án đúng (kiểm chứng):* **C**.

## CHƯƠNG 4: PHƯƠNG TRÌNH SAI PHÂN

*(Phạm vi PDF: Trang 20–23. Tự luận: Bài 1–2 gồm PTSP tuyến tính hệ số hằng và Hệ PTSP tuyến tính cấp 1. Trắc nghiệm: Câu 1–24).*

### Dạng 4.1: Nhận diện phương trình sai phân, cấp phương trình và phương trình đặc trưng

* **Mức độ:** Nhận biết.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[JSON-BANK]` *(cho câu nhận diện định nghĩa/cấp)* kết hợp `[AUTO-CODE]` *(cho câu tìm phương trình đặc trưng)*.

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Phân biệt PTSP (chứa dãy $y_{n+2}, y_{n+1}, y_n, y_{n-1}$) với phương trình vi phân ($y'', y', \mathrm{d}x, \mathrm{d}y$) và phương trình hàm ẩn ($xe^y - ye^{2x} = 5$).

  * Cấp của PTSP = hiệu giữa chỉ số lớn nhất và nhỏ nhất xuất hiện trong phương trình (ví dụ $y_{n+2} - 4y_{n+1} = n + 1$ chỉ có cấp $(n+2)-(n+1) = 1$, còn $y_{n+1} + y_n + y_{n-1} = \sqrt{n}$ có cấp $(n+1)-(n-1) = 2$).

  * PTĐT của $a y_{n+2} + b y_{n+1} + c y_n = 0$ là $ak^2 + bk + c = 0$ ($a, b, c \in \mathbb{Z}, a \ne 0$).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Thấy chỉ số $n + 2$ trong $y_{n+2} - 4y_{n+1} = n + 1$ liền kết luận là cấp 2 (quên kiểm tra thiếu $y_n$).

  2. Hoán đổi hệ số $b$ và $c$ trong phương trình đặc trưng (viết $k^2 + ck + b = 0$ thay vì $k^2 + bk + c = 0$).

  3. Bỏ sót hệ số tự do $c$ (viết $k^2 + bk = 0$) hoặc nhầm sang phương trình vi phân $y'' - y = x + 1$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 9 (Trang 22):** Phương trình nào trong các phương trình sau là phương trình sai phân tuyến tính cấp hai?

    * (1): $y_{n+2} - 4y_{n+1} = n + 1$

    * (2): $y'' - y = x + 1$

    * (3): $y_{n+1} + y_n + y_{n-1} = \sqrt{n}$

    * A. Phương trình (1).

    * B. Phương trình (2).

    * C. Phương trình (3).

    * D. Phương trình (1) và (2).

    * *Đáp án đúng (kiểm chứng):* **C**.

  * **Câu 10 (Trang 22):** Phương trình đặc trưng của phương trình sai phân $y_{n+2} + y_{n+1} + 3y_n = 0$ là

    * A. $k^2 + k = 0$.

    * B. $k^2 + 3k + 1 = 0$.

    * C. $k^2 + k + 3 = 0$.

    * D. $k^2 + 3k = 0$.

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng 4.2: Nghiệm tổng quát của phương trình sai phân tuyến tính cấp 2 thuần nhất

* **Mức độ:** Nhận biết / Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu (1 câu nghiệm thực/kép, 1 câu nghiệm phức).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Phương trình: $a y_{n+2} + b y_{n+1} + c y_n = 0$ (có thể đảo vế như $y_{n+2} = 10y_{n+1} - 25y_n$ hoặc $11y_n = 5y_{n+2} + 6y_{n+1}$).

  * **3 trường hợp sinh ngược từ nghiệm đặc trưng:**

    1. 2 nghiệm thực phân biệt $k_1, k_2 \in \mathbb{Q}^*$ (thường nguyên hoặc phân số tối giản nhỏ như $1, -\frac{1}{3}, -\frac{11}{5}$): $y_n = C_1 k_1^n + C_2 k_2^n$.

    2. Nghiệm kép $k_0 \in \left\{\pm 1, \pm 2, \pm 3, \pm 5, \pm \frac{1}{2}\right\}$: $y_n = (C_1 + C_2 n)k_0^n$.

    3. Nghiệm phức $k = \alpha \pm i\beta = r(\cos\varphi \pm i\sin\varphi)$: chọn góc $\varphi$ đẹp thuộc $\left\{\frac{\pi}{6}, \frac{\pi}{4}, \frac{\pi}{3}, \frac{\pi}{2}, \frac{2\pi}{3}, \frac{3\pi}{4}, \frac{5\pi}{6}\right\}$ và $r \in \{1, \sqrt{2}, 2\}$ để hệ số $a, b, c$ nguyên (ví dụ $k^2 \pm k + 1 = 0$, $k^2 + 2k + 2 = 0$, $k^2 + 1 = 0$). Nghiệm: $y_n = r^n(C_1\cos n\varphi + C_2\sin n\varphi)$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Đổi dấu nghiệm $k_1, k_2$ (ra $(-2)^n, (-3)^n$ thay vì $2^n, 3^n$) hoặc quên chuyển vế nên sai dấu phương trình đặc trưng.

  2. Với nghiệm phức: chọn sai góc phần tư của $\varphi$ (ví dụ $k = -1 + i$ nhưng lấy $\varphi = \frac{\pi}{4}$ thay vì $\frac{3\pi}{4}$, hoặc $k = -\frac{1}{2} + i\frac{\sqrt{3}}{2}$ lấy $\frac{\pi}{3}$ thay vì $\frac{2\pi}{3}$); quên thừa số $r^n$ hoặc viết nhầm thành $r^{2n}$.

  3. Với nghiệm kép: quên nhân $n$ ở $C_2$, hoặc viết sai thành $C_1 + C_2 n k_0^n$, hoặc dùng công thức nghiệm bậc 3 $(C_1 + C_2 n + C_3 n^2)k_0^n$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 1 (Trang 21):** Nghiệm tổng quát của phương trình sai phân $y_{n+2} - 5y_{n+1} + 6y_n = 0$ là

    * A. $y_n = C_1 \cdot 2^n + C_2 \cdot 3^n$.

    * B. $y_n = C_1 \cdot (-2)^n + C_2 \cdot (-3)^n$.

    * C. $y_n = C_1 \cdot 2^n + C_2 \cdot (-3)^n$.

    * D. $y_n = C_1 \cdot (-2)^n + C_2 \cdot 3^n$.

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Câu 12 (Trang 22):** Nghiệm tổng quát của phương trình sai phân $y_{n+2} + 2y_{n+1} + 2y_n = 0$ là

    * A. $y_n = 2^{\frac{n}{2}}\left(C_1\cos\frac{n\pi}{2} - C_2\sin\frac{n\pi}{2}\right)$.

    * B. $y_n = 2^n\left(C_1\cos\frac{n\pi}{4} + C_2\sin\frac{n\pi}{4}\right)$.

    * C. $y_n = C_1\cos\frac{3n\pi}{4} + C_2\sin\frac{3n\pi}{4}$.

    * D. $y_n = 2^{\frac{n}{2}}\left(C_1\cos\frac{3n\pi}{4} + C_2\sin\frac{3n\pi}{4}\right)$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 4.3: Nghiệm riêng của phương trình sai phân thuần nhất thỏa mãn điều kiện đầu ($y_0, y_1$)

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 1 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Sinh ngược từ công thức nghiệm tổng quát (nghiệm thực hoặc nghiệm kép) và chọn $C_1, C_2 \in \mathbb{Z}$ (hoặc bán nguyên $\frac{k}{2}$) rồi tính ngược $y_0, y_1 \in \mathbb{Z}$.

  * Ví dụ: $y_{n+2} - y_n = 0$ với $y_0, y_1 \in \mathbb{Z}$; $y_{n+2} - 2k_0 y_{n+1} + k_0^2 y_n = 0$ ($k_0 \in \{1, 2, 3\}$) với $y_0 = C_1$, $y_1 = (C_1 + C_2)k_0$.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Đổi dấu $C_1$ hoặc $C_2$ khi giải hệ 2 ẩn $y_0, y_1$.

  2. Thay $n = 1$ vào $(C_1 + C_2 n)k_0^n$ nhưng quên nhân $k_0$ bên ngoài (dẫn tới $C_2$ sai hệ số, ví dụ $(3n + 2)3^n$ thay vì $(n + 2)3^n$).

  3. Nhầm vai trò của $C_1$ và $C_2$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 3 (Trang 21):** Nghiệm riêng của phương trình sai phân $y_{n+2} - y_n = 0$ thỏa mãn $y_0 = 1, y_1 = 2$ là

    * A. $y_n = \frac{3}{2} + \frac{1}{2}(-1)^n$.

    * B. $y_n = \frac{3}{2} - \frac{1}{2}(-1)^n$.

    * C. $y_n = -\frac{3}{2} + \frac{1}{2}(-1)^n$.

    * D. $y_n = -\frac{3}{2} - \frac{1}{2}(-1)^n$.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Câu 23 (Trang 23):** Nghiệm riêng của phương trình sai phân $y_{n+2} - 6y_{n+1} + 9y_n = 0$ thỏa mãn $y_0 = 2, y_1 = 9$ là

    * A. $y_n = (3n + 2)3^n$.

    * B. $y_n = (n - 2)3^n$.

    * C. $y_n = (-n + 2)3^n$.

    * D. $y_n = (n + 2)3^n$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 4.4: Nhận dạng cấu trúc nghiệm riêng $y_n^*$ và Kiểm tra nghiệm / Tìm tham số của PTSP không thuần nhất

* **Mức độ:** Thông hiểu.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * **Nhận dạng** $y_n^*$**:** Với vế phải $f(n) = \alpha^n P_m(n)$ ($\alpha \in \mathbb{Z}^*, m \in \{0, 1, 2\}$):
    

    $$
    y_n^* = n^s \alpha^n Q_m(n)
    $$

    
    trong đó $s \in \{0, 1, 2\}$ là bội của $\alpha$ trong PTĐT. (Lưu ý: nếu vế phải chỉ là đa thức $P_m(n)$ thì $\alpha = 1$).

  * **Kiểm tra nghiệm / Tìm tham số** $(A, B)$**:** Cho trước $y_n = \alpha^n + P_m(n)$ hoặc $y_n = An^2 - Bn$, thay trực tiếp vào vế trái $a y_{n+2} + b y_{n+1} + c y_n$ để đồng nhất hệ số tìm vế phải hoặc tìm $(A, B)$ nguyên nhỏ.

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Quên kiểm tra $\alpha = 1$ (hoặc $\alpha = 2$) có phải là nghiệm của PTĐT hay không $\Rightarrow$ thiếu hoặc thừa thừa số $n^s$.

  2. Thiếu hệ số tự do trong đa thức $Q_m(n)$ (chỉ ghi $An$ thay vì $An + B$).

  3. Quên giữ thừa số $\alpha^n$ trong $y_n^*$ (chỉ ghi $An + B$ thay vì $2^n(An + B)$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 5 (Trang 21):** Phương trình sai phân $y_{n+2} + y_{n+1} - 2y_n = 2^n(n + 1)$ có một nghiệm riêng dạng

    * A. $y_n^* = 2^n(An^2 + Bn)$.

    * B. $y_n^* = 2^n(An + B)$.

    * C. $y_n^* = An + B$.

    * D. $y_n^* = An^2 + Bn$.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Câu 14 (Trang 22):** Với giá trị nào của $A, B$ thì $y_n = An^2 - Bn$ là nghiệm của phương trình $y_{n+2} + 4y_{n+1} - 5y_n = 12n + 8$?

    * A. $A = 1; B = 1$.

    * B. $A = -1; B = 0$.

    * C. $A = 0; B = 1$.

    * D. $A = 1; B = 0$.

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng 4.5: Tìm nghiệm tổng quát và nghiệm riêng của PTSP tuyến tính cấp 2 không thuần nhất

*(Ghi chú mở rộng từ Tự luận Bài 2, Trang 20–21: Hệ PTSP tuyến tính cấp 1 gồm 2 ẩn* $x_{n+1}, y_{n+1}$ *không xuất hiện trong phần trắc nghiệm PDF, nhưng có thể khử biến đưa về PTSP cấp 2 thuộc dạng này).*

* **Mức độ:** Vận dụng.

* **Ước lượng số câu trong đề 40 câu:** 2 câu.

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Cấu trúc tham số & Ràng buộc toán học:**

  * Phương trình: $a y_{n+2} + b y_{n+1} + c y_n = f(n)$ với $f(n) \in \{d, \alpha^n, \alpha^{n+1}, pn + q, \alpha^n(pn + q)\}$.

  * Ràng buộc sinh đề cho kết quả đẹp:

    * Khi $f(n) = \alpha^n$ ($\alpha$ không là nghiệm PTĐT): $y_n^* = \frac{1}{a\alpha^2 + b\alpha + c}\alpha^n$. Chọn $a, b, c, \alpha$ để mẫu $a\alpha^2 + b\alpha + c \in \{\pm 2, \pm 3, \pm 5, \pm 7\}$.

    * Khi $f(n) = pn + q$ và $k = 1$ là nghiệm đơn của PTĐT: $y_n^* = n(An + B)$, chọn $p, q$ sao cho $A, B$ là nguyên hoặc bán nguyên ($\frac{k}{2}$).

    * Khi có điều kiện đầu $y_0, y_1$: thay vào nghiệm tổng quát đầy đủ $y_n = y_n^{\text{tn}} + y_n^*$ (không thay vào $y_n^{\text{tn}}$ riêng lẻ).

* **Lỗi sai phổ biến để tạo đáp án nhiễu (Distractors):**

  1. Thay điều kiện đầu $(y_0, y_1)$ vào nghiệm thuần nhất $y_n^{\text{tn}}$ trước rồi mới cộng $y_n^*$ (dẫn đến sai $C_1, C_2$).

  2. Viết nhầm $\frac{\alpha^n}{M}$ thành $\left(\frac{\alpha}{M}\right)^n$ hoặc nhầm $2^{n+1}$ với $2^n$ (thừa/thiếu hệ số $2$).

  3. Sai dấu của nghiệm riêng $y_n^*$ (ví dụ $+\frac{n^2 + 11n}{2}$ thay vì $-\frac{n^2 + 11n}{2}$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Câu 6 (Trang 21):** Nghiệm tổng quát của phương trình sai phân $3y_{n+2} - 2y_{n+1} - y_n = 2^{n+1}$ là

    * A. $y_n = C_1 + C_2 \cdot \left(-\frac{1}{3}\right)^n + \frac{2}{7} \cdot 2^{n+1}$.

    * B. $y_n = C_1 + C_2 \cdot \left(-\frac{1}{3}\right)^n + 2^{n+1}$.

    * C. $y_n = C_1 + C_2 \cdot \left(-\frac{1}{3}\right)^n + \frac{1}{7} \cdot 2^n$.

    * D. $y_n = C_1 + C_2 \cdot \left(-\frac{1}{3}\right)^n + \frac{2}{7} \cdot 2^n$.

    * *Đáp án đúng (kiểm chứng):* **D**.

  * **Câu 20 (Trang 23):** Nghiệm tổng quát của phương trình sai phân $y_{n+2} - 3y_{n+1} + 2y_n = n + 5$ là

    * A. $y_n = -\frac{n^2 + 11n}{2} + C_1 2^n + C_2$.

    * B. $y_n = \frac{n^2 - 9n}{2} + C_1 2^n + C_2$.

    * C. $y_n = \frac{n^2 + 11n}{2} + C_1 2^n + C_2$.

    * D. $y_n = \frac{9n - n^2}{2} + C_1 2^n + C_2$.

    * *Đáp án đúng (kiểm chứng):* **A**.

## MA TRẬN ĐỀ MẪU 40 CÂU (THỜI GIAN: 50 PHÚT)

| Chương | Mã dạng | Tên dạng bài | Mức độ | Nguồn sinh | Số câu | TG/câu (phút) | Tổng TG (phút) | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| **Chương 1:** Hàm số một biến *(14 câu – 35%)* | 1.1 | Giới hạn một bên & giới hạn tại vô cực (mũ, lượng giác bị chặn) | Thông hiểu | `[AUTO-CODE]` | 2 | 1,00 | 2,00 | 
|  | 1.2 | Giới hạn vô định $\infty - \infty$ (căn thức) & $\frac{0}{0}$ (VCB tương đương) | Thông hiểu | `[AUTO-CODE]` | 2 | 1,25 | 2,50 | 
|  | 1.3 | Giới hạn dạng vô định mũ $1^\infty$ (số $e$) | Thông hiểu | `[AUTO-CODE]` | 2 | 1,25 | 2,50 | 
|  | 1.4 | Giới hạn ứng dụng quy tắc L'Hôpital | Vận dụng | `[AUTO-CODE]` | 1 | 1,50 | 1,50 | 
|  | 1.5 | Tìm tham số $m$ để hàm số liên tục tại một điểm | Thông hiểu | `[AUTO-CODE]` | 2 | 1,25 | 2,50 | 
|  | 1.6 | Đạo hàm & vi phân cấp 1, cấp 2 hàm một biến | Nhận biết / Thông hiểu | `[AUTO-CODE]` | 2 | 1,00 | 2,00 | 
|  | 1.7 | Tích phân bất định cơ bản & phân thức hữu tỉ | Nhận biết | `[AUTO-CODE]` | 1 | 1,00 | 1,00 | 
|  | 1.8 | Tích phân bất định đổi biến phi tuyến & từng phần | Vận dụng | `[AUTO-CODE]` | 2 | 1,75 | 3,50 | 
| **Chương 2:** Hàm nhiều biến *(10 câu – 25%)* | 2.1 | Đạo hàm riêng cấp 1 & Vi phân toàn phần | Nhận biết | `[AUTO-CODE]` | 2 | 0,75 | 1,50 | 
|  | 2.2 | Đạo hàm riêng cấp 2 & Vi phân cấp 2 | Thông hiểu | `[AUTO-CODE]` | 2 | 1,25 | 2,50 | 
|  | 2.3 | Đạo hàm riêng của hàm ẩn $F(x, y, z) = 0$ | Vận dụng | `[AUTO-CODE]` | 1 | 1,50 | 1,50 | 
|  | 2.4 | Điểm dừng & Cực trị tự do của hàm hai biến | Thông hiểu / Vận dụng | `[AUTO-CODE]` | 3 | 1,33 | 4,00 | 
|  | 2.5 | Cực trị có điều kiện (Lagrange / thế biến) | Vận dụng | `[AUTO-CODE]` | 2 | 1,50 | 3,00 | 
| **Chương 3:** Phương trình vi phân *(8 câu – 20%)* | 3.1 | PTVP cấp 1 tách biến | Thông hiểu | `[AUTO-CODE]` | 1 | 1,25 | 1,25 | 
|  | 3.2 | PTVP cấp 1 đẳng cấp | Vận dụng | `[AUTO-CODE]` | 1 | 1,50 | 1,50 | 
|  | 3.3 | PTVP toàn phần | Thông hiểu | `[AUTO-CODE]` | 1 | 1,00 | 1,00 | 
|  | 3.4 | PTVP tuyến tính cấp 1 & Bernoulli | Vận dụng | `[AUTO-CODE]` | 1 | 1,75 | 1,75 | 
|  | 3.5 | PTVP tuyến tính cấp 2 thuần nhất hệ số hằng | Nhận biết / Thông hiểu | `[AUTO-CODE]` | 2 | 1,00 | 2,00 | 
|  | 3.6 | PTVP tuyến tính cấp 2 không thuần nhất (nhận dạng $y^*$ & giải) | Thông hiểu / Vận dụng | `[AUTO-CODE]` | 2 | 1,50 | 3,00 | 
| **Chương 4:** Phương trình sai phân *(8 câu – 20%)* | 4.1 | Nhận diện PTSP, cấp phương trình & PT đặc trưng | Nhận biết | `[JSON-BANK]` / `[AUTO-CODE]` | 1 | 0,50 | 0,50 | 
|  | 4.2 | Nghiệm tổng quát PTSP tuyến tính cấp 2 thuần nhất | Nhận biết / Thông hiểu | `[AUTO-CODE]` | 2 | 1,00 | 2,00 | 
|  | 4.3 | Nghiệm riêng PTSP thuần nhất theo điều kiện đầu | Thông hiểu | `[AUTO-CODE]` | 1 | 1,25 | 1,25 | 
|  | 4.4 | Nhận dạng cấu trúc $y_n^*$ & Kiểm tra nghiệm / Tìm tham số | Thông hiểu | `[AUTO-CODE]` | 2 | 1,13 | 2,25 | 
|  | 4.5 | Nghiệm tổng quát & nghiệm riêng PTSP không thuần nhất | Vận dụng | `[AUTO-CODE]` | 2 | 1,75 | 3,50 | 
| **TỔNG CỘNG** | **24 dạng** | **Toàn bộ 4 Chương** | **NB: 8 | TH: 19 | VD: 13** | **\~97,5% AUTO-CODE** | **40** | **1,25** | **50,00** | 
