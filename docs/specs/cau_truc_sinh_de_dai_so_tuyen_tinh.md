# Đặc tả Cấu trúc Dạng bài & Sinh đề Thi Tự động — Môn Đại số Tuyến tính

> **Nguồn tài liệu:** Bộ 6 file *Bài tập Đại số tuyến tính 2026* (Phần I đến Phần VI, tổng 240 bài gồm 48 bài tự luận, 96 bài trắc nghiệm nhiều phương án, 48 bài trắc nghiệm Đúng/Sai và 48 bài trắc nghiệm trả lời ngắn).
>
> **Cấu trúc đề thi mục tiêu (16 câu):**
>
> * **Phần I:** 8 câu trắc nghiệm nhiều lựa chọn (A, B, C, D).
>
> * **Phần II:** 4 câu trắc nghiệm Đúng/Sai (mỗi câu 1 đề dẫn chung + 4 mệnh đề a, b, c, d).
>
> * **Phần III:** 4 câu trắc nghiệm trả lời ngắn (giữ nguyên định dạng thi viết gốc trên giấy với 5 kiểu đáp án chuẩn hóa cho UI nhập liệu trên web: `[SCALAR]`, `[MATRIX]`, `[VECTOR]`, `[CONDITION]`, `[PARAMETRIC]`).
>
> **Lưu ý về đáp án:** Toàn bộ 6 file PDF đã phân sẵn 3 nhóm Trắc nghiệm nhưng không kèm bảng đáp án in sẵn. Mọi đáp án trong các ví dụ tiêu biểu dưới đây đều đã được giải và kiểm chứng chính xác bằng tính toán đại số.

## PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN (8 CÂU — A, B, C, D)

### Dạng I.1: Phép toán ma trận, ma trận chuyển vị và lũy thừa ma trận $A^n$

* **Chương tương ứng:** Chương 1 — Ma trận và Định thức (*Bài 1.9 – 1.16*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(câu tính* $A^2, A^n, AB^T, 2A^TB^T + 2C^T$*)* kết hợp `[JSON-BANK]` *(câu tính chất giao hoán* $AB = BA$ *từ* $A^2 - B^2 = (A - B)(A + B)$*)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Kích thước ma trận: $2 \times 2$, $3 \times 3$, hoặc ma trận chữ nhật $2 \times 3$, $4 \times 3$, $1 \times 3$.

  * **Lũy thừa** $A^n$**:** Dùng ma trận hạng 1 có vết $t = \operatorname{tr}(A) \in \{\pm 2, \pm 3, \pm 4\}$ (sinh từ $A = uv^T \Rightarrow A^2 = tA \Rightarrow A^n = t^{n-1}A$), hoặc khối Jordan cấp 3 $A = \begin{pmatrix} \lambda & 1 & 0 \\ 0 & \lambda & 1 \\ 0 & 0 & \lambda \end{pmatrix}$ ($\lambda \in \mathbb{R}$).

  * **Biểu thức tuyến tính & chuyển vị:** Chọn phần tử nguyên thuộc $[-8; 9]$, kiểm tra điều kiện cỡ ma trận tương thích (hoặc cố tình cho không tương thích làm bẫy).

  * **Đầu ra:** Biểu thức dạng $k^{n-1}A$, ma trận kết quả, hoặc cặp tham số $(\alpha, \beta)$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 1.12 (Phần I, trang 2):** Xét ma trận
    

    $$
    A = \begin{pmatrix} 1 & -1 \\ -2 & 2 \end{pmatrix}
    $$

    
    Biểu thức tổng quát cho $A^n$ là:

    * A. $A^n = 3A$.

    * B. $A^n = 3^{n-1}A$.

    * C. $A^n = 3^n A$.

    * D. Không có phương án nào ở trên đúng.

    * *Đáp án đúng (kiểm chứng):* **B**.

### Dạng I.2: Tính định thức và giải phương trình định thức

* **Chương tương ứng:** Chương 1 — Ma trận và Định thức (*Bài 1.17 – 1.24*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Kích thước định thức: $3 \times 3$ (ưu tiên cho trắc nghiệm để tính nhanh).

  * Có chứa tham số $x$ hoặc bộ tham số $(a, b, c, m)$:

    * Dạng đối xứng đặc biệt: $\begin{vmatrix} x - a & b & b \\ b & x - a & b \\ b & b & x - a \end{vmatrix} = 0$ (nghiệm $x = a + b$ bội 2 và $x = a - 2b$ nguyên đẹp).

    * Dạng cột chứa $x, x^2$ giải phương trình bậc 2 hệ số nguyên có 2 nghiệm nguyên.

    * Dạng định thức cấp 3 có 3 hàng/cột lập thành cấp số cộng ($\det = 0$) hoặc khai triển theo phép biến đổi sơ cấp từ $\det B = 1$.

  * **Đầu ra:** Tập nghiệm $\{x_1, x_2\}$, bậc đa thức, hoặc giá trị định thức nguyên.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 1.19 (Phần I, trang 4):** Các nghiệm của phương trình
    

    $$
    \begin{vmatrix} x - 1 & 1 & 1 \\ 1 & x - 1 & 1 \\ 1 & 1 & x - 1 \end{vmatrix} = 0
    $$

    
    là:

    * A. $1, 2$

    * B. $-1, 2$

    * C. $1, -2$

    * D. $-1, -2$

    * *Đáp án đúng (kiểm chứng):* **B**.

### Dạng I.3: Ma trận nghịch đảo, điều kiện khả nghịch và Hạng ma trận

* **Chương tương ứng:** Chương 2 — Ma trận nghịch đảo – Hạng ma trận (*Bài 2.9 – 2.24*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(tính* $A^{-1}$*, tìm phần tử* $\alpha$ *trong* $kA^{-1}$*, tính* $r(A)$*)* kết hợp `[JSON-BANK]` *(tính chất phản đối xứng cấp lẻ, đếm ma trận nhị phân* $2 \times 2$ *khả nghịch)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Kích thước: $2 \times 2$, $3 \times 3$, $4 \times 4$ (tam giác/đối xứng theo tham số $x$), hoặc $4 \times 5$ (cho bài tính hạng $r(A)$).

  * **Sinh ma trận** $3 \times 3$ **có** $A^{-1}$ **đẹp:** Chọn $\det(A) \in \{\pm 1, \pm 2, \pm 5, \pm 10\}$ rồi hỏi ma trận $k A^{-1}$ (với $k = \det A$) hoặc hỏi 1 phần tử ẩn $\alpha$ trong $kA^{-1}$ để sinh viên dùng công thức phần bù đại số $A_{ji}$.

  * **Sinh ma trận hạng** $r$**:** Ghép $r$ hàng độc lập tuyến tính với $(m - r)$ hàng là tổ hợp tuyến tính nguyên của chúng.

  * **Đầu ra:** Ma trận $A^{-1}$, giá trị $\alpha \in \mathbb{Z}$, hạng $r(A) \in \{1, 2, 3, 4\}$, hoặc điều kiện $x \notin \{x_1, x_2\}$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 2.16 (Phần II, trang 3):** Cho $A = \begin{pmatrix} 1 & -1 & 1 \\ 2 & 1 & -3 \\ 1 & 1 & 1 \end{pmatrix}$ và $10B = \begin{pmatrix} 4 & 2 & 2 \\ -5 & 0 & \alpha \\ 1 & -2 & 3 \end{pmatrix}$. Nếu $B$ là ma trận nghịch đảo của ma trận $A$, thì $\alpha$ là:

    * A. $5$

    * B. $-1$

    * C. $2$

    * D. $-2$

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Bài 2.22 (Phần II, trang 4):** Hạng của ma trận
    

    $$
    A = \begin{pmatrix} 1 & 3 & 2 & 4 & 1 \\ 0 & 0 & 2 & 2 & 0 \\ 2 & 6 & 2 & 6 & 2 \\ 3 & 9 & 1 & 10 & 6 \end{pmatrix}
    $$

    
    là

    * A. $1$

    * B. $2$

    * C. $3$

    * D. $4$

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng I.4: Biện luận số nghiệm của Hệ phương trình tuyến tính (thuần nhất và không thuần nhất)

* **Chương tương ứng:** Chương 3 — Hệ phương trình tuyến tính (*Bài 3.9 – 3.24*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(chủ yếu)* kết hợp `[JSON-BANK]` *(định lý Kronecker–Capelli về* $\operatorname{rank}(A)$ *cho* $Ax = 0$*, Bài 3.10)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Số ẩn: 3 ẩn $(x, y, z)$ hoặc 4 ẩn $(x, y, z, w)$; ma trận hệ số cỡ $3 \times 3$ hoặc $4 \times 4$.

  * Chứa 1 hoặc 2 tham số ($\lambda, \mu, k, a, b, c$):

    * **Hệ có vô số nghiệm / vô nghiệm:** Sinh hàng 3 là tổ hợp tuyến tính $p \cdot h_1 + q \cdot h_2$ ($p, q \in \mathbb{Z}^*$) để $\det(A) = 0$; vế phải $b_3 = p b_1 + q b_2$ cho vô số nghiệm, khác thì vô nghiệm.

    * **Hệ thuần nhất có nghiệm không tầm thường:** Giải $\det(A(\lambda)) = 0$ có nghiệm nguyên, hoặc hỏi tỷ số nghiệm như $\frac{xz}{y^2}, x + \frac{y}{z}$.

  * **Đầu ra:** Kết luận số nghiệm, giá trị tham số $\lambda, k \in \mathbb{Z}$ (hoặc thập phân gọn như $1{,}6$), hoặc hệ thức ràng buộc giữa $(\lambda, \mu)$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 3.17 (Phần III, trang 3–4):** Xét hệ phương trình sau:
    

    $$
    \begin{cases} 2x + 3y + 4z = 13 \\ 5x + 7y + 7z = 26 \\ 9x + 13y + 15z = 13\lambda \end{cases}
    $$

    
    Giá trị của $\lambda$ để hệ có vô số nghiệm là

    * A. $1$

    * B. $2$

    * C. $3$

    * D. $4$

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng I.5: Độc lập tuyến tính, cơ sở, tọa độ vector và đổi cơ sở

* **Chương tương ứng:** Chương 4 — Cơ sở, số chiều của không gian tuyến tính (*Bài 4.9 – 4.24*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(tìm* $k, \lambda$ *để ĐLTT/cơ sở, tính* $[x]_a, [x]_b$*)* kết hợp `[JSON-BANK]` *(lý thuyết hệ sinh, cơ sở, ma trận chuyển cơ sở* $T_{ab}T_{bc}T_{ca} = I$*, Bài 4.12, 4.15, 4.17, 4.23)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Không gian $\mathbb{R}^2, \mathbb{R}^3, \mathbb{R}^4$.

  * **Tìm tham số** $k, \lambda$ **để hệ 3 vector ĐLTT / cơ sở:** Sinh định thức cấp 3 bậc nhất theo $k$ (hoặc bậc 2 dạng $k^2 - a^2 \ne 0$) để điều kiện là $k \ne k_0$ ($k_0 \in \mathbb{Z}$).

  * **Đổi tọa độ** $[x]_a \to [x]_b$**:** Cho $b_1, b_2, b_3$ biểu diễn qua $(a)$ tạo thành ma trận chuyển cơ sở $T_{ab}$ cỡ $3 \times 3$ khả nghịch ($\det T_{ab} \ne 0$). Sinh ngược bằng cách chọn trước $[x]_b \in \mathbb{Z}^3$ rồi tính $[x]_a = T_{ab}[x]_b$ để đáp án luôn là vector nguyên.

  * **Đầu ra:** Điều kiện tham số ($k \ne 2, \lambda = -4$), hoặc vector tọa độ nguyên trong $\mathbb{Z}^3, \mathbb{Z}^4$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 4.10 (Phần IV, trang 2):** Cho $(1, 0, -1), (1, 1, 0), (k, 1, -1)$ là ba vectơ thuộc $\mathbb{R}^3$. Với những giá trị nào của $k \in \mathbb{R}$ thì các vectơ này độc lập tuyến tính?

    * A. $k \ne -2$.

    * B. $k \ne 2$.

    * C. $k \ne -1$.

    * D. $k \ne 1$.

    * *Đáp án đúng (kiểm chứng):* **B**.

  * **Bài 4.21 (Phần IV, trang 3):** Cho $(a) = \{a_1, a_2, a_3\}, (b) = \{b_1, b_2, b_3\}$ là hai cơ sở nào đấy của không gian tuyến tính $U$ sao cho
    

    $$
    b_1 = 2a_1 + a_2 - 3a_3; \quad b_2 = a_1 + 2a_2 + a_3; \quad b_3 = 3a_1 - a_2 + a_3
    $$

    
    Cho $x$ là phần tử của không gian $U$ có tọa độ theo cơ sở $(a)$ là $[x]_a = (-2, 7, -3)$. Tọa độ của phần tử $x$ theo cơ sở $(b)$ là:

    * A. Không tính được

    * B. $[x]_b = (-4, 15, 10)$

    * C. $[x]_b = (1, 2, -2)$

    * D. $[x]_b = (4, 9, -4)$

    * *Đáp án đúng (kiểm chứng):* **C**.

### Dạng I.6: Biểu diễn tuyến tính, Ánh xạ tuyến tính và Ma trận của ánh xạ

* **Chương tương ứng:** Chương 5 — Biểu diễn tuyến tính – Ánh xạ tuyến tính (*Bài 5.9 – 5.24*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(chủ yếu)* kết hợp `[JSON-BANK]` *(nhận diện ánh xạ không tuyến tính, Bài 5.16)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Không gian $\mathbb{R}^2 \to \mathbb{R}^2$, $\mathbb{R}^2 \to \mathbb{R}^3$, $\mathbb{R}^3 \to \mathbb{R}^3$, $\mathbb{R}^4 \to \mathbb{R}^3$.

  * **Biểu diễn tuyến tính** $x = \alpha u + \beta v$**:** Chọn trước $\alpha, \beta \in [-6; 6] \cap \mathbb{Z}^*$ rồi tính $x = \alpha u + \beta v$ để nghiệm duy nhất và nguyên.

  * **Tìm ảnh** $T(v)$ **hoặc quy tắc** $T(x, y)$ **từ ảnh của một cơ sở:** Cho cơ sở $B = \{b_1, b_2\}$ của $\mathbb{R}^2$ với $\det(b_1, b_2) = \pm 1$ để giải nhanh tọa độ.

  * **Ma trận** $[T]_B$ **trên cơ sở** $B$**:** Dùng cơ sở hoán vị (như $\{(0, 1), (1, 0)\}$) hoặc cơ sở tam giác $\{(1, 1, 1), (1, 1, 0), (1, 0, 0)\}$ để $P^{-1}$ toàn phần tử nguyên $\in \{-1, 0, 1\}$.

  * **Đầu ra:** Biểu thức $\alpha u + \beta v$, công thức $T(x, y)$, vector ảnh/tạo ảnh, hoặc ma trận $[T]_B$ cỡ $2 \times 2$ / $3 \times 3$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 5.11 (Phần V, trang 2):** Trong không gian tuyến tính $\mathbb{R}^3$ cho hệ $\{u, v\}$ gồm hai phần tử $u = (1, 2, -2), v = (2, 1, 4)$. Biểu diễn tuyến tính của phần tử $x = (-3, 6, -26)$ theo hệ $\{u, v\}$ là:

    * A. $x = 2u + 4v$

    * B. $x = 7u - 2v$

    * C. $x = 5u - 4v$

    * D. $x = -u + 6v$

    * *Đáp án đúng (kiểm chứng):* **C**.

  * **Bài 5.15 (Phần V, trang 3):** Cho $T : \mathbb{R}^2 \to \mathbb{R}^2$ được xác định bởi $T(x, y) = (x + y, x - y)$. Ma trận nào sau đây là ma trận của $T$ đối với cơ sở $\{(0, 1), (1, 0)\}$ cho cả miền xác định và miền giá trị của $T$?

    * A. $\begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}$

    * B. $\begin{pmatrix} -1 & 1 \\ 1 & 1 \end{pmatrix}$

    * C. $\begin{pmatrix} 1 & -1 \\ 1 & 1 \end{pmatrix}$

    * D. $\begin{pmatrix} -1 & 1 \\ 1 & -1 \end{pmatrix}$

    * *Đáp án đúng (kiểm chứng):* **B**.

### Dạng I.7: Đa thức đặc trưng, Giá trị riêng và Vector riêng của ma trận

* **Chương tương ứng:** Chương 6 — Giá trị riêng – Vector riêng và Chéo hóa (*Bài 6.9 – 6.17, 6.19, 6.20, 6.22*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Kích thước ma trận: $2 \times 2$, $3 \times 3$, hoặc ma trận tam giác $4 \times 4$ (đọc thẳng giá trị riêng trên đường chéo chính).

  * **Sinh ma trận** $3 \times 3$ **có giá trị riêng nguyên:** Chọn $D = \operatorname{diag}(\lambda_1, \lambda_2, \lambda_3)$ với $\lambda_i \in [-4; 6] \cap \mathbb{Z}$ và ma trận $P$ nguyên có $\det P = \pm 1$, tạo $A = PDP^{-1}$.

  * **Tính chất giá trị riêng của** $A + kI$**:** Nếu $A + k_i I$ nhận $\mu$ là giá trị riêng thì $\lambda_i = \mu - k_i$ là giá trị riêng của $A \Rightarrow \det A = \prod \lambda_i$ (Bài 6.17).

  * **Đầu ra:** Đa thức đặc trưng $P_A(\lambda)$, tập giá trị riêng kèm bội đại số, đẳng thức $Ax = \lambda x$, hoặc $\det A \in \mathbb{Z}$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 6.9 (Phần VI, trang 2):** Xét ma trận $A$ được cho bởi:
    

    $$
    A = \begin{pmatrix} 1 & -3 & 3 \\ 3 & -5 & 3 \\ 6 & -6 & 4 \end{pmatrix}
    $$

    
    Các giá trị riêng của $A$ là:

    * A. $\lambda = -2$ (bội hai) và $\lambda = 4$.

    * B. $\lambda = 2$ (bội ba).

    * C. $\lambda = 2$ (bội hai) và $\lambda = 4$.

    * D. Đáp án khác.

    * *Đáp án đúng (kiểm chứng):* **A**.

  * **Bài 6.17 (Phần VI, trang 3):** Cho ma trận vuông thực cấp ba $A$ sao cho cả ba ma trận $A + 2I, A - I$ và $A - 5I$ đều nhận $\lambda = 4$ là một trong các giá trị riêng của chúng. Khi đó định thức của ma trận $A$ là:

    * A. $\det A = -16$

    * B. Không tính được

    * C. $\det A = 270$

    * D. $\det A = 90$

    * *Đáp án đúng (kiểm chứng):* **D**.

### Dạng I.8: Chéo hóa ma trận và Ma trận đồng dạng $f(A)$

* **Chương tương ứng:** Chương 6 — Giá trị riêng – Vector riêng và Chéo hóa (*Bài 6.18, 6.21, 6.23, 6.24*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(chủ yếu)* kết hợp `[JSON-BANK]` *(số lượng ma trận đường chéo đồng dạng với* $A$ *là* $3! = 6$ *khi 3 giá trị riêng phân biệt, hoặc* $\frac{3!}{2!} = 3$ *khi có 1 giá trị riêng bội 2)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Kích thước: $2 \times 2$ (cho bài đồng dạng $pA + qI$) hoặc $3 \times 3$ (tam giác trên có 3 phần tử đường chéo phân biệt, hoặc ma trận khối đối xứng).

  * Nếu $A \sim \operatorname{diag}(\lambda_1, \lambda_2)$ thì $pA + qI \sim \operatorname{diag}(p\lambda_1 + q, p\lambda_2 + q)$ (hoặc kiểm tra bất biến vết $\operatorname{tr}$ và định thức $\det$ với các ma trận $2 \times 2$ trong đáp án).

  * **Đầu ra:** Ma trận đường chéo/đồng dạng $2 \times 2$, số lượng ma trận đường chéo ($1, 3, 6$, vô số), hoặc khẳng định chéo hóa được của $M$ và $M^2$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 6.23 (Phần VI, trang 4):** Cho ma trận vuông cấp hai $A$ sao cho $A$ đồng dạng với ma trận đường chéo $\begin{pmatrix} 3 & 0 \\ 0 & 5 \end{pmatrix}$. Khi đó ma trận $2A - I$ đồng dạng với ma trận nào sau đây:

    * A. $\begin{pmatrix} 5 & 0 \\ 0 & 7 \end{pmatrix}$.

    * B. $\begin{pmatrix} 6 & 0 \\ 0 & 10 \end{pmatrix}$.

    * C. $\begin{pmatrix} 5 & 0 \\ 0 & 9 \end{pmatrix}$.

    * D. $\begin{pmatrix} 2 & 0 \\ 0 & 4 \end{pmatrix}$.

    * *Đáp án đúng (kiểm chứng):* **C**.

## PHẦN II: TRẮC NGHIỆM ĐÚNG / SAI (4 CÂU — MỖI CÂU 4 MỆNH ĐỀ a, b, c, d)

### Dạng II.1: Tính chất định thức, ma trận nghịch đảo và hạng ma trận tích

* **Chương tương ứng:** Chương 1 & Chương 2 (*Bài 1.25 – 1.32, Bài 2.25 – 2.32*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(đa số)* kết hợp `[JSON-BANK]` *(tính chất phép toán ma trận Bài 1.28, 1.29)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * **Nhóm Định thức:** Cho cấp $n \in \{3, 4\}$, $\det A$ và $\det(kA)$ (hoặc $\det(A - cI)$), hoặc cho ma trận cụ thể $3 \times 3$, $4 \times 4$ (tính phần tử ma trận phụ hợp $m_{ij}$).

  * **Nhóm Khả nghịch & Hạng:** Cho phương trình đa thức ma trận (như $\det(A^3 - 4A) = 2026$ hoặc $A^3 - A^2 - A + I = 0$), hoặc cho $A_{3\times 4}, B_{4\times 3}$ với tích $AB$ cụ thể cỡ $3 \times 3$ khả nghịch ($\det(AB) \ne 0$).

* **Phân tích cấu trúc 4 mệnh đề a, b, c, d từ cùng 1 dữ kiện gốc:**

  * *Kiểu 1 (Định thức nhân vô hướng / nhân tử hóa — Bài 1.26, 1.30):*

    * **Ý a:** Kiểm tra dấu khi đưa hằng số hoặc lũy thừa lẻ ra ngoài định thức (bẫy quên $(-1)^n$ hoặc $(-1)^{2025}$).

    * **Ý b:** Tính $\det(kA)$ hoặc $\det(kA^p - mA^q)$ với phép tách nhân tử chung $A^q(A - cI)$ (bẫy quên lũy thừa $k^n$).

    * **Ý c, d:** Đổi hệ số $k$ (chẵn/lẻ, âm/dương) để kiểm tra sự hiểu nhất quán quy tắc $\det(kA) = k^n \det A$.

  * *Kiểu 2 (Hạng và khả nghịch của tích* $AB, BA$ *— Bài 2.31, 2.32):*

    * **Ý a:** Hỏi trực tiếp hạng $r(AB)$ (tính $\det(AB)$).

    * **Ý b:** Suy luận hạng từng ma trận thành phần $r(A) + r(B)$ hoặc so sánh $r(A) = r(B)$ từ bất đẳng thức $r(AB) \le \min(r(A), r(B))$.

    * **Ý c:** Hỏi tính suy biến $\det(BA) = 0$ (do cỡ $BA$ lớn hơn hạng tối đa).

    * **Ý d:** Hỏi hạng của ma trận tích ngược $r(BA)$ (dùng $r((AB)^2) \le r(BA) \le r(B)$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 1.30 (Phần I, trang 5):** Cho $A$ là một ma trận vuông cấp $3$ thỏa mãn 2 yêu cầu là $\det A = -1$ và $\det(A - 2I) = 5$. Khi đó ta chỉ ra được:

    * a) $\det(A^{2026} - 2A^{2025}) = 5$. *(Sai — bằng* $-5$*)*

    * b) $\det(4A^3 - 2A^4) = 40$. *(Đúng)*

    * c) $\det(3A^3 - 6A^2) = 135$. *(Đúng)*

    * d) $\det(4A^3 - 8A^2) = 320$. *(Đúng)*

  * **Bài 2.31 (Phần II, trang 6):** Cho $A$ là một ma trận thực cỡ $3 \times 4$ và $B$ là một ma trận thực cỡ $4 \times 3$ sao cho
    

    $$
    AB = \begin{pmatrix} 2 & 1 & 5 \\ 1 & 3 & -2 \\ 4 & 4 & 1 \end{pmatrix}
    $$

    
    Khi đó ta khẳng định được rằng:

    * a) $r(AB) = 3$. *(Đúng — vì* $\det(AB) = -27 \ne 0$*)*

    * b) $r(A) + r(B) = 6$. *(Đúng — vì* $r(A) = r(B) = 3$*)*

    * c) $\det(BA) = 0$. *(Đúng — vì* $BA$ *cỡ* $4 \times 4$ *nhưng* $r(BA) \le 3$*)*

    * d) $r(BA) = 3$. *(Đúng — vì* $3 = r((AB)^2) \le r(BA) \le 3$*)*

### Dạng II.2: Giải và biện luận Hệ phương trình tuyến tính (Cramer, Khử Gauss, Thuần nhất)

* **Chương tương ứng:** Chương 3 — Hệ phương trình tuyến tính (*Bài 3.25 – 3.32*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(chủ yếu)* kết hợp `[JSON-BANK]` *(lý thuyết hạng* $r(A), r(\bar{A})$ *và số ẩn tự do cho* $A_{3\times 4}$*, Bài 3.29)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Hệ 3 phương trình 3 ẩn (Cramer hoặc thuần nhất đối xứng chứa $\lambda$), hệ 4 phương trình 4 ẩn (Cramer hỏi $D_i$), hoặc hệ 3 phương trình 4 ẩn (có 1–2 ẩn tự do).

  * Ràng buộc: Sinh ngược từ nghiệm nguyên $(x_1, x_2, x_3) \in [-3; 4]^3$ hoặc từ tham số $\lambda$ sao cho $\det A(\lambda) = (\lambda + 2)(\lambda - 1)^2$ có nghiệm nguyên đẹp.

* **Phân tích cấu trúc 4 mệnh đề a, b, c, d từ cùng 1 dữ kiện gốc:**

  * *Kiểu 1 (Hệ Cramer số hoặc chứa tham số* $a$ *— Bài 3.25, 3.27, 3.28):*

    * **Ý a, b, c:** Lần lượt kiểm tra từng ẩn $x_1, x_2, x_3$ (hoặc định thức $D_1, D_2, D_3$).

    * **Ý d:** Kiểm tra tổng $x_1 + x_2 + x_3$ hoặc giá trị định thức chính $D$.

  * *Kiểu 2 (Hệ thuần nhất / hệ chữ nhật có tham số* $\lambda$ *— Bài 3.30, 3.31, 3.32):*

    * **Ý a:** Hỏi điều kiện tham số $\lambda$ để hệ có nghiệm (hoặc có nghiệm không tầm thường), hoặc hỏi $r(A) = r(\bar{A})$.

    * **Ý b, c:** Hỏi số ẩn tự do ứng với từng giá trị cụ thể của $\lambda$ (bẫy nghiệm bội $\lambda = 1$ cho 2 ẩn tự do chứ không phải 1 ẩn tự do), hoặc công thức biểu diễn ẩn chính qua ẩn tự do.

    * **Ý d:** Mệnh đề bẫy khái niệm (ví dụ "với $\lambda = -2$ hệ có nghiệm tầm thường" — luôn Đúng vì hệ thuần nhất luôn có nghiệm tầm thường $0$!) hoặc kiểm tra tổ hợp tuyến tính của các phương trình.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 3.25 (Phần III, trang 5):** Cho $(x_1, x_2, x_3)$ là nghiệm của hệ Cramer
    

    $$
    \begin{cases} 2x_1 + x_2 - 3x_3 = -5 \\ 4x_1 + 3x_2 + x_3 = 13 \\ x_1 + 2x_2 + 5x_3 = 20 \end{cases}
    $$

    
    Khi đó ta có:

    * a) $x_1 = 2$ *(Sai —* $x_1 = 1$*)*

    * b) $x_2 = 2$ *(Đúng)*

    * c) $x_3 = 3$ *(Đúng)*

    * d) $x_1 + x_2 + x_3 = 5$ *(Sai — tổng bằng* $6$*)*

  * **Bài 3.32 (Phần III, trang 6):** Cho hệ phương trình tuyến tính thuần nhất
    

    $$
    \begin{cases} \lambda x_1 + x_2 + x_3 = 0 \\ x_1 + \lambda x_2 + x_3 = 0 \\ x_1 + x_2 + \lambda x_3 = 0 \end{cases}
    $$

    
    Ta có các khẳng định sau:

    * a) Điều kiện để hệ có nghiệm không tầm thường là $\lambda \in \{-2, 1\}$. *(Đúng)*

    * b) Với $\lambda = 1$ hệ có nghiệm với $1$ ẩn tự do. *(Sai —* $r(A) = 1 \Rightarrow 2$ *ẩn tự do)*

    * c) Với $\lambda = 2$ hệ có nghiệm với $1$ ẩn tự do. *(Sai — hệ có nghiệm duy nhất,* $0$ *ẩn tự do)*

    * d) Với $\lambda = -2$ hệ có nghiệm tầm thường. *(Đúng — hệ thuần nhất luôn có nghiệm* $(0, 0, 0)$*)*

### Dạng II.3: Cơ sở, chuyển cơ sở và Ánh xạ tuyến tính qua ma trận

* **Chương tương ứng:** Chương 4 & Chương 5 (*Bài 4.25 – 4.32, Bài 5.25 – 5.32*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(chuyển cơ sở, tọa độ, ảnh/tạo ảnh ma trận)* kết hợp `[JSON-BANK]` *(bao tuyến tính* $\langle a \rangle$*, hệ sinh, Bài 4.32, 5.27, 5.28)*.

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Cho cơ sở $(a) = \{a_1, a_2, a_3\}$ của $\mathbb{R}^3$ với $\det(T_{ea}) = \pm 1$ để nghịch đảo $T_{ae}$ có toàn bộ phần tử nguyên (như Bài 4.25), hoặc cho ma trận ánh xạ $A$ cỡ $3 \times 3$ có $\det A \in \{\pm 1, \pm 2, \pm 5\}$.

  * Với dạng hệ vector trong $\mathbb{R}^3, \mathbb{R}^4$: cho 4–5 vector nguyên nhỏ $\in [-3; 4]$.

* **Phân tích cấu trúc 4 mệnh đề a, b, c, d từ cùng 1 dữ kiện gốc:**

  * *Kiểu 1 (Chuyển cơ sở & tọa độ — Bài 4.25, 4.26):*

    * **Ý a:** Hỏi ma trận chuyển cơ sở $T_{ea}$ (bẫy kinh điển: xếp vector cơ sở theo **hàng** thay vì theo **cột**).

    * **Ý b:** Hỏi ma trận chuyển cơ sở ngược $T_{ae} = T_{ea}^{-1}$.

    * **Ý c, d:** Hỏi tọa độ của từng vector cơ sở cũ theo cơ sở mới ($[e_1]_a, [e_2]_a$ — bẫy lấy hàng thay vì cột của $T_{ae}$).

  * *Kiểu 2 (Ánh xạ tuyến tính cho bởi ma trận* $A$ *— Bài 5.32):*

    * **Ý a:** Hỏi ảnh của vector cơ sở chính tắc $f(e_i)$ (cột thứ $i$ của $A$; bẫy lấy hàng thứ $i$).

    * **Ý b:** Hỏi giá trị ảnh $f(x_0) = A x_0$ tại một vector $x_0$ cụ thể.

    * **Ý c:** Bài toán ngược — tìm tạo ảnh $x$ biết $f(x) = y_0$ (giải $Ax = y_0$).

    * **Ý d:** Hỏi tính đơn ánh/song ánh ($f(x) = f(y) \Rightarrow x = y \Leftrightarrow \det A \ne 0$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 4.25 (Phần IV, trang 4):** Trong không gian tuyến tính $\mathbb{R}^3$ cho cơ sở chính tắc $(e) = \{e_1, e_2, e_3\}$ và cơ sở $(a) = \{a_1, a_2, a_3\}$ với
    

    $$
    a_1 = (1, 3, 2), \quad a_2 = (2, 1, -2), \quad a_3 = (1, 2, 1).
    $$

    
    Khi đó ta có các khẳng định:

    * a) Ma trận chuyển cơ sở từ $(e)$ sang $(a)$ là $T_{ea} = \begin{pmatrix} 1 & 3 & 2 \\ 2 & 1 & -2 \\ 1 & 2 & 1 \end{pmatrix}$. *(Sai — phải xếp* $a_1, a_2, a_3$ *theo cột)*

    * b) Ma trận chuyển cơ sở từ $(a)$ sang $(e)$ là $T_{ae} = \begin{pmatrix} -5 & 4 & -3 \\ -1 & 1 & -1 \\ 8 & -6 & 5 \end{pmatrix}$. *(Đúng)*

    * c) Tọa độ của $e_1$ theo cơ sở $(a)$ là $[e_1]_a = (-5, 4, -3)$. *(Sai — đúng là* $(-5, -1, 8)$*)*

    * d) Tọa độ của $e_2$ theo cơ sở $(a)$ là $[e_2]_a = (4, 1, -6)$. *(Đúng)*

  * **Bài 5.32 (Phần V, trang 6):** Cho $f : \mathbb{R}^3 \to \mathbb{R}^3$ là một ánh xạ tuyến tính sao cho ma trận của nó theo cơ sở chính tắc $(e) = \{e_1, e_2, e_3\}$ của $\mathbb{R}^3$ là
    

    $$
    A = \begin{pmatrix} 3 & 1 & -1 \\ 2 & 1 & 3 \\ 1 & 1 & 2 \end{pmatrix}
    $$

    
    Khi đó ta có các khẳng định:

    * a) $f(e_2) = (2, 1, 3)$. *(Sai — đúng là* $(1, 1, 1)$*)*

    * b) $f(3, 1, 4) = (4, 19, 10)$. *(Sai — đúng là* $(6, 19, 12)$*)*

    * c) Nếu $f(x) = (2, 12, 7)$ thì $x = (2, -1, 3)$. *(Đúng)*

    * d) Nếu $f(x) = f(y)$ thì $x = y$. *(Đúng — vì* $\det A = -5 \ne 0$*)*

### Dạng II.4: Giá trị riêng, Vector riêng, Chéo hóa và Ma trận đồng dạng

* **Chương tương ứng:** Chương 6 — Giá trị riêng – Vector riêng và Chéo hóa (*Bài 6.25 – 6.32*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Cho 1 ma trận vuông $A$ cỡ $3 \times 3$ (hoặc $2 \times 2$, hoặc 4 ma trận $2 \times 2$ trong Bài 6.32).

  * Ràng buộc sinh $A$: Chọn đa thức đặc trưng có 3 nghiệm nguyên phân biệt (như $0, 1, 5$), 1 nghiệm bội 2 + 1 nghiệm đơn (như $2, 2, 6$ hoặc $-2, -2, -6$), hoặc vô nghiệm thực ($A = \begin{pmatrix} 1 & -2 \\ 1 & 1 \end{pmatrix}$). Kiểm soát số chiều không gian riêng $\dim E_{\lambda} = n - r(A - \lambda I)$ để chủ động tạo cả trường hợp chéo hóa được lẫn không chéo hóa được.

* **Phân tích cấu trúc 4 mệnh đề a, b, c, d từ cùng 1 dữ kiện gốc:**

  * **Ý a:** Hỏi đa thức đặc trưng $\det(A - \lambda I)$ (bẫy dấu bậc lẻ $-\lambda^3$ vs $+\lambda^3$) hoặc tồn tại giá trị riêng bội 2 / kiểm tra bộ vector $u_1, u_2, u_3$ có phải vector riêng.

  * **Ý b:** Hỏi một giá trị riêng cụ thể ($\lambda = 1, 6, 8\dots$) hoặc tính chất cơ sở của $\{u_1, u_2, u_3\}$ / tính đồng dạng.

  * **Ý c:** Hỏi tổng các giá trị riêng ($\operatorname{tr} A$, hoặc $\operatorname{tr}(A^2 + A)$) hoặc kết luận $A$ có chéo hóa được hay không.

  * **Ý d:** Hỏi khẳng định tổng hợp về vector riêng (vector riêng của $A^{2026} + 3A$, hai vector riêng cùng giá trị riêng đơn luôn tỷ lệ) hoặc dạng ma trận đường chéo đồng dạng với $A$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 6.26 (Phần VI, trang 5):** Cho ma trận
    

    $$
    A = \begin{pmatrix} 3 & 1 & 2 \\ 1 & 3 & 2 \\ 1 & 1 & 4 \end{pmatrix}
    $$

    
    Với ma trận $A$ ta có các khẳng định sau:

    * a) Ma trận $A$ có $1$ giá trị riêng bội $2$. *(Đúng —* $\lambda = 2$ *bội 2)*

    * b) Giá trị riêng đơn của $A$ là $\lambda = 8$. *(Sai — đúng là* $\lambda = 6$*)*

    * c) Ma trận $A$ không chéo hóa được. *(Sai —* $r(A - 2I) = 1 \Rightarrow \dim E_2 = 2$*, chéo hóa được)*

    * d) Hai véc tơ riêng của $A$, ứng với cùng một giá trị riêng đơn, luôn tỷ lệ với nhau. *(Đúng)*

## PHẦN III: TRẮC NGHIỆM TRẢ LỜI NGẮN (4 CÂU — BẢN GỐC THI VIẾT PHÂN LOẠI THEO 5 KIỂU ĐÁP ÁN)

> **Quy ước 5 nhãn kiểu đáp án cho UI nhập liệu & bộ chấm tự động trên web:**
>
> * `[SCALAR]`: 1 số nguyên, phân số tối giản hoặc số thập phân gọn.
>
> * `[MATRIX]`: Lưới nhập ma trận $m \times n$ (có hỗ trợ phân số dạng `a/b` nếu phần tử không nguyên).
>
> * `[VECTOR]`: Bộ tọa độ/nghiệm duy nhất dạng `(x1, x2, ..., xn)`.
>
> * `[CONDITION]`: Điều kiện hoặc tập giá trị tham số (ví dụ: $\lambda \ne \frac{133}{17}$, $x \in \{-12; -1; 0\}$).
>
> * `[PARAMETRIC]`: Khung nhập nghiệm tổng quát có tham số tự do dạng $X = X_0 + t\cdot V$ (1 tham số) hoặc $X = X_0 + t_1 V_1 + t_2 V_2$ (2 tham số).

### Dạng III.1: Tính giá trị định thức, hạng ma trận, đếm giá trị tham số và tìm $\lambda$ đơn trị — `[SCALAR]`

* **Chương tương ứng:** Chương 1 (*Bài 1.33–1.36*), Chương 2 (*Bài 2.33, 2.36–2.40*), Chương 3 (*Bài 3.36, 3.37, 3.39, 3.40*), Chương 5 (*Bài 5.34, 5.35*), Chương 6 (*Bài 6.35*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Kiểu đáp án:** `[SCALAR]`

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Định thức $3 \times 3$ dạng Vandermonde biến thể / logarit (kết quả $0, \pm 1$).

  * Ma trận $3 \times 4$, $3 \times 3$ chứa $x$, ma trận $9 \times 12$ cấp số cộng hoặc phản đối xứng $5 \times 5$ (hỏi $r(A)$ hoặc số giá trị $x$ để $r(A) = 2$).

  * Hệ 3 PT 4 ẩn / hệ thuần nhất 3 ẩn chứa $\lambda$ (tìm $\lambda$ duy nhất để hệ có nghiệm hoặc tổng các giá trị phân biệt của $\lambda$).

  * Vector $x = (x_1, x_2, x_3, \lambda) \in \mathbb{R}^4$ biểu diễn qua 3 vector (tìm $\lambda$ duy nhất); hoặc tính $r(A - \lambda I)$ tại giá trị riêng bội 2 của ma trận $3 \times 3$.

* **Quy cách đáp án:** Số nguyên duy nhất (như `1`, `3`, `-13`, `7`, `2`) hoặc phân số tối giản `p/q` (không cần làm tròn thập phân nếu cho nhập phân số).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 2.36 (Phần II, trang 6):** Tìm số giá trị của $x$ để ma trận
    

    $$
    \begin{pmatrix} x + 3 & 5 & 2 \\ 1 & 7 + x & 6 \\ 2 & 5 & x + 3 \end{pmatrix}
    $$

    
    có hạng bằng $2$.

    * *Đáp án đúng (`[SCALAR]`):* $3$ *(tại* $x \in \{-12, -1, 0\}$ *đều có* $r(A) = 2$*)*.

  * **Bài 3.36 (Phần III, trang 7):** Cho hệ phương trình
    

    $$
    \begin{cases} x_1 + 3x_2 + x_3 - 2x_4 = -2 \\ 2x_1 + x_2 - x_3 + 5x_4 = 7 \\ x_1 + 8x_2 + 4x_3 - 11x_4 = \lambda \end{cases}
    $$

    
    Với giá trị nào của $\lambda$ thì hệ có nghiệm?

    * *Đáp án đúng (`[SCALAR]`):* $-13$.

  * **Bài 6.35 (Phần VI, trang 7):** Cho ma trận vuông
    

    $$
    A = \begin{pmatrix} -2 & 1 & 1 \\ 1 & -2 & 1 \\ 2 & -2 & -3 \end{pmatrix}
    $$

    
    Với $\lambda$ là giá trị riêng bội $2$ của $A$, hãy cho biết $r(A - \lambda I)$ là bao nhiêu?

    * *Đáp án đúng (`[SCALAR]`):* $2$ *(ứng với* $\lambda = -3$*)*.

### Dạng III.2: Giải phương trình ma trận, tìm ma trận chuyển cơ sở, ma trận ánh xạ và ma trận đường chéo đồng dạng — `[MATRIX]`

* **Chương tương ứng:** Chương 2 (*Bài 2.34*), Chương 4 (*Bài 4.34, 4.36, 4.37*), Chương 5 (*Bài 5.37–5.39*), Chương 6 (*Bài 6.34, 6.39, 6.40*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Kiểu đáp án:** `[MATRIX]`

* **Đặc điểm tham số, Kích thước ma trận kết quả & Lưu ý phân số/nguyên:**

  * **Giải phương trình** $AX = B$ **(Bài 2.34):**

    * Kích thước kết quả: $3 \times 3$ (hoặc $2 \times 2$, $2 \times 3$ nếu mở rộng).

    * Kiểu phần tử: **Có thể là phân số** (ví dụ Bài 2.34 có $\det A = 10$, kết quả gồm các phân số mẫu $5, 10$). Nếu muốn sinh luôn nguyên, ràng buộc $\det A = \pm 1$.

  * **Ma trận chuyển cơ sở** $T_{ab}, T_{ba}$ **(Bài 4.34, 4.36, 4.37) & Ma trận ánh xạ** $[f]_a, [f]_b, [f]_u$ **(Bài 5.37–5.39):**

    * Kích thước kết quả: $3 \times 3$.

    * Kiểu phần tử: **Thường chứa phân số** (ví dụ Bài 4.34 có $\det T_{ab} = 40 \Rightarrow$ phần tử mẫu $4, 8, 20, 40$; Bài 5.37 có phần tử $-\frac{2}{3}, -\frac{4}{3}$). UI lưới ma trận bắt buộc hỗ trợ parser phân số `a/b`.

  * **Ma trận đường chéo đồng dạng** $D$ **(Bài 6.34, 6.39, 6.40):**

    * Kích thước kết quả: $3 \times 3$ (Bài 6.34), $4 \times 4$ (Bài 6.39), hoặc $10 \times 10$ (Bài 6.40 — dạng đặc biệt hạng 2).

    * Kiểu phần tử: **Luôn nguyên** (khi đa thức đặc trưng sinh từ nghiệm nguyên); lưu ý bộ chấm web phải chấp nhận **mọi hoán vị thứ tự các phần tử trên đường chéo chính** (ví dụ $\operatorname{diag}(1, 1, 7) \equiv \operatorname{diag}(7, 1, 1)$).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 2.34 (Phần II, trang 6):** Cho phương trình ma trận
    

    $$
    \begin{pmatrix} 3 & 1 & -1 \\ 5 & 1 & 2 \\ 1 & -1 & 2 \end{pmatrix} X = \begin{pmatrix} -1 & 1 & 2 \\ 2 & 4 & -1 \\ 3 & 2 & 1 \end{pmatrix}
    $$

    
    Hãy cho biết nghiệm của phương trình là gì?

    * *Đáp án đúng (`[MATRIX]`* $3 \times 3$*, phần tử phân số):*
      

      $$
      X = \begin{pmatrix} \frac{3}{10} & \frac{3}{5} & \frac{6}{5} \\ -\frac{11}{10} & -\frac{1}{5} & -\frac{17}{5} \\ \frac{4}{5} & \frac{3}{5} & -\frac{9}{5} \end{pmatrix}
      $$

  * **Bài 5.37 (Phần V, trang 6):** Cho ánh xạ tuyến tính $f : \mathbb{R}^3 \to \mathbb{R}^3$ xác định bởi công thức
    

    $$
    f(x) = (x_1 + x_2 + 2x_3,\, 4x_1 - 3x_2 + 2x_3,\, 2x_1 - x_2 + 2x_3)
    $$

    
    với mọi $x = (x_1, x_2, x_3) \in \mathbb{R}^3$. Hãy xác định ma trận của ánh xạ $f$ trên cơ sở $(a) = \{a_1, a_2, a_3\}$ của $\mathbb{R}^3$, biết rằng $a_1 = (0, 2, 0),\, a_2 = (-2, 0, 0),\, a_3 = (0, 0, 3)$.

    * *Đáp án đúng (`[MATRIX]`* $3 \times 3$*, phần tử phân số):*
      

      $$
      [f]_a = \begin{pmatrix} -3 & -4 & 3 \\ -1 & 1 & -3 \\ -\frac{2}{3} & -\frac{4}{3} & 2 \end{pmatrix}
      $$

  * **Bài 6.34 (Phần VI, trang 7):** Hãy xác định ma trận đường chéo đồng dạng với ma trận sau (nếu có):
    

    $$
    A = \begin{pmatrix} 2 & 1 & -2 \\ 1 & 2 & -2 \\ -2 & -2 & 5 \end{pmatrix}
    $$

    * *Đáp án đúng (`[MATRIX]`* $3 \times 3$*, phần tử nguyên — chấp nhận mọi hoán vị đường chéo):*
      

      $$
      D = \begin{pmatrix} 1 & 0 & 0 \\ 0 & 1 & 0 \\ 0 & 0 & 7 \end{pmatrix}
      $$

### Dạng III.3: Tìm nghiệm duy nhất hệ Cramer, tọa độ vector theo cơ sở và ảnh của vector — `[VECTOR]`

* **Chương tương ứng:** Chương 3 (*Bài 3.38*), Chương 4 (*Bài 4.33, 4.35, 4.38*), Chương 5 (*Bài 5.40*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Kiểu đáp án:** `[VECTOR]`

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * Hệ Cramer 4 phương trình 4 ẩn (Bài 3.38), tìm tọa độ $[x]_e \in \mathbb{R}^3$, $[x]_b \in \mathbb{R}^3$, $[x]_a \in \mathbb{R}^4$ (Bài 4.33, 4.35, 4.38), hoặc tính $f(v) \in \mathbb{R}^4$ từ ảnh của 4 vector cơ sở (Bài 5.40).

  * Ràng buộc tạo đề: Sinh ngược từ vector kết quả có tọa độ nguyên thuộc $[-5; 5]^n$ để đầu ra gọn (trường hợp đổi cơ sở bất kỳ như Bài 4.35 có thể ra phân số nên khung nhập vector cần cho phép `p/q`).

* **Quy cách đáp án:** Bộ có thứ tự $n$ tọa độ ($n = 3$ hoặc $n = 4$) theo dạng `(c1, c2, c3)` hoặc `(c1, c2, c3, c4)`.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 3.38 (Phần III, trang 7):** Cho hệ Cramer
    

    $$
    \begin{cases} x_1 + x_2 - x_3 + x_4 = -1 \\ 2x_1 + 3x_2 + x_3 + 5x_4 = 1 \\ 2x_1 + x_2 + 3x_3 - 2x_4 = 2 \\ 4x_1 - x_2 + 3x_3 + 3x_4 = 17 \end{cases}
    $$

    
    Nghiệm của hệ là gì?

    * *Đáp án đúng (`[VECTOR]` trong* $\mathbb{R}^4$*, nguyên):* $(2, -3, 1, 1)$.

  * **Bài 4.38 (Phần IV, trang 7):** Trong không gian tuyến tính $\mathbb{R}^4$ cho cơ sở $(a) = \{a_1, a_2, a_3, a_4\}$ gồm các phần tử
    

    $$
    a_1 = (1, 1, -2, -1), \quad a_2 = (1, 2, 1, 3), \quad a_3 = (2, -1, 2, 3), \quad a_4 = (1, 3, -1, 1).
    $$

    
    Tọa độ của phần tử $x = (2, -5, 5, 5)$ theo cơ sở $(a)$ là gì?

    * *Đáp án đúng (`[VECTOR]` trong* $\mathbb{R}^4$*, nguyên):* $[x]_a = (1, 2, 1, -3)$.

### Dạng III.4: Tìm điều kiện tham số, tập nghiệm phương trình định thức và tập giá trị riêng — `[CONDITION]`

* **Chương tương ứng:** Chương 1 (*Bài 1.37–1.39*), Chương 2 (*Bài 2.35*), Chương 3 (*Bài 3.35*), Chương 4 (*Bài 4.39*), Chương 6 (*Bài 6.33, 6.36–6.38*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]` *(chủ yếu)* kết hợp `[JSON-BANK]` *(nhận diện đặc điểm ma trận từ vector riêng* $e_1$ *hoặc* $u = (1,1,1,1)$*, Bài 6.37–6.38)*.

* **Kiểu đáp án:** `[CONDITION]`

* **Đặc điểm tham số & Ràng buộc tạo đề:**

  * **Điều kiện khác (**$\ne$**):** Tìm $\lambda$ để hệ 4 phương trình 4 ẩn có nghiệm duy nhất (Bài 3.35: $\det A(\lambda) \ne 0$) hoặc để 4 vector là cơ sở của $\mathbb{R}^4$ (Bài 4.39).

  * **Tập giá trị hữu hạn (**$\in \{...\}$**):** Giải phương trình định thức $3 \times 3$ (Bài 1.37–1.39), hoặc liệt kê các giá trị riêng kèm bội (Bài 6.33, 6.36).

  * Ràng buộc: Sinh $\det A(\lambda)$ bậc nhất hoặc tích các nhân tử bậc nhất để nghiệm là số nguyên hoặc phân số tối giản gọn.

* **Quy cách đáp án:** Biểu thức so sánh (`lambda != 133/17`, `x != 1; x != -2`) hoặc tập hợp không phân biệt thứ tự (`{1; 2; -3}`, kèm bội nếu đề yêu cầu).

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 3.35 (Phần III, trang 7):** Cho hệ phương trình
    

    $$
    \begin{cases} 3x_1 + 2x_2 - x_3 + 2x_4 = 1 \\ 2x_1 - x_2 - x_3 + \lambda x_4 = -1 \\ x_1 + x_2 + x_3 - 2x_4 = 3 \\ 3x_1 - x_2 + 4x_3 + 3x_4 = 8 \end{cases}
    $$

    
    Với điều kiện nào của $\lambda$ thì hệ có nghiệm duy nhất?

    * *Đáp án đúng (`[CONDITION]`):* $\lambda \ne \frac{133}{17}$.

  * **Bài 4.39 (Phần IV, trang 7):** Trong không gian tuyến tính $\mathbb{R}^4$ các phần tử
    

    $$
    a_1 = (1, 1, 1, 1), \quad a_2 = (2, 1, \lambda, 1), \quad a_3 = (1, \lambda, 1, 2), \quad a_4 = (\lambda, 1, 2, 1).
    $$

    
    Xác định điều kiện của $\lambda$ sao cho hệ $(a) = \{a_1, a_2, a_3, a_4\}$ là cơ sở của $\mathbb{R}^4$.

    * *Đáp án đúng (`[CONDITION]`):* $\det(a_1, a_2, a_3, a_4) \ne 0$ *(giải phương trình đa thức theo* $\lambda$ *cho điều kiện* $\lambda \notin S$*)*.

### Dạng III.5: Tìm nghiệm tổng quát có ẩn tự do, tập biểu diễn tuyến tính và cơ sở không gian con — `[PARAMETRIC]`

* **Chương tương ứng:** Chương 3 (*Bài 3.33, 3.34*), Chương 4 (*Bài 4.40*), Chương 5 (*Bài 5.33, 5.36*).

* **Phân loại nguồn sinh đề:** `[AUTO-CODE]`

* **Kiểu đáp án:** `[PARAMETRIC]`

* **Đặc điểm tham số, Số ẩn tự do & Cấu trúc khung nhập trên web:**

  * **Số ẩn tự do thường gặp:**

    * **1 tham số tự do (**$t \in \mathbb{R}$**):** Hệ 3 phương trình 4 ẩn có hạng $r(A) = r(\bar{A}) = 3$ (Bài 3.33), hoặc tìm tất cả biểu diễn tuyến tính của $a_4$ qua $\{a_1, a_2, a_3, a_4\}$ trong $\mathbb{R}^3$ (Bài 5.36). Web dựng khung nhập dạng:
      

      $$
      X = X_0 + t \cdot V \quad (t \in \mathbb{R})
      $$

    * **2 tham số tự do (**$t_1, t_2 \in \mathbb{R}$**):** Hệ 3 phương trình 5 ẩn có hạng $r(A) = r(\bar{A}) = 3$ (Bài 3.34). Web dựng khung nhập dạng:
      

      $$
      X = X_0 + t_1 \cdot V_1 + t_2 \cdot V_2 \quad (t_1, t_2 \in \mathbb{R})
      $$

    * **3 vector cơ sở (không gian con nghiệm của 1 phương trình trong** $\mathbb{R}^4$**, Bài 4.40):** $\dim M = 3$, nghiệm tổng quát có 3 tham số tự do $x = t_1 v_1 + t_2 v_2 + t_3 v_3$.

  * **Lưu ý chấm tự động trên web:** Do cách chọn ẩn tự do và hệ số tỷ lệ của $V$ không duy nhất, bộ chấm không so sánh chuỗi trực tiếp mà kiểm tra đại số: (1) $X_0$ là một nghiệm riêng ($A X_0 = b$), (2) các vector chỉ phương $V_i$ độc lập tuyến tính và thỏa mãn $A V_i = 0$, (3) số lượng $V_i$ bằng đúng $n - r(A)$.

* **Ví dụ tiêu biểu (Trích PDF):**

  * **Bài 3.33 (Phần III, trang 7):** Cho hệ phương trình
    

    $$
    \begin{cases} 2x_1 + x_2 + 3x_3 + x_4 = 2 \\ 2x_1 + 2x_2 - x_3 + 4x_4 = 5 \\ 4x_1 + 3x_2 + x_3 - 5x_4 = 6 \end{cases}
    $$

    
    Hãy đưa ra nghiệm tổng quát của hệ.

    * *Đáp án đúng (`[PARAMETRIC]` — 1 ẩn tự do* $x_4 = t \in \mathbb{R}$*):*
      

      $$
      X = \begin{pmatrix} -4 \\ 7 \\ 1 \\ 0 \end{pmatrix} + t\begin{pmatrix} 36 \\ -43 \\ -10 \\ 1 \end{pmatrix}, \quad t \in \mathbb{R}
      $$

  * **Bài 3.34 (Phần III, trang 7):** Cho hệ phương trình
    

    $$
    \begin{cases} x_1 + 2x_2 - x_3 + x_4 + 2x_5 = 1 \\ 2x_1 + 3x_2 + 2x_3 + 2x_4 - x_5 = 4 \\ 5x_1 + 8x_2 + 2x_3 + 3x_4 + 2x_5 = 8 \end{cases}
    $$

    
    Hãy đưa ra nghiệm tổng quát của hệ.

    * *Đáp án đúng (`[PARAMETRIC]` — 2 ẩn tự do* $t_1, t_2 \in \mathbb{R}$*, dạng* $X = X_0 + t_1 V_1 + t_2 V_2$*).*

## MA TRẬN ĐỀ CHUẨN (8 CÂU PHẦN I — 4 CÂU PHẦN II — 4 CÂU PHẦN III)

| Phần thi | Câu số | Chương | Mã dạng | Tên dạng bài | Nguồn sinh | Kiểu đáp án / Quy cách đầu ra | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| **Phần I:** Nhiều lựa chọn *(8 câu — A, B, C, D)* | 1 | Chương 1 | I.1 | Phép toán ma trận, chuyển vị & lũy thừa $A^n$ | `[AUTO-CODE]` | Chọn A/B/C/D ($2\times 2, 3\times 3$) | 
|  | 2 | Chương 1 | I.2 | Tính định thức & giải phương trình định thức | `[AUTO-CODE]` | Chọn A/B/C/D (định thức $3\times 3$) | 
|  | 3 | Chương 2 | I.3 | Ma trận nghịch đảo & Hạng ma trận | `[AUTO-CODE]` | Chọn A/B/C/D ($3\times 3, 4\times 5$) | 
|  | 4 | Chương 3 | I.4 | Biện luận số nghiệm hệ PTTT theo tham số $\lambda, k$ | `[AUTO-CODE]` | Chọn A/B/C/D (hệ 3 ẩn) | 
|  | 5 | Chương 4 | I.5 | ĐLTT, cơ sở, tọa độ vector & đổi cơ sở | `[AUTO-CODE]` / `[JSON-BANK]` | Chọn A/B/C/D ($\mathbb{R}^3$) | 
|  | 6 | Chương 5 | I.6 | Biểu diễn tuyến tính & Ma trận ánh xạ $[T]_B$ | `[AUTO-CODE]` | Chọn A/B/C/D ($2\times 2, 3\times 3$) | 
|  | 7 | Chương 6 | I.7 | Đa thức đặc trưng, giá trị riêng & vector riêng | `[AUTO-CODE]` | Chọn A/B/C/D ($3\times 3, 4\times 4$) | 
|  | 8 | Chương 6 | I.8 | Chéo hóa ma trận & Ma trận đồng dạng $pA + qI$ | `[AUTO-CODE]` | Chọn A/B/C/D ($2\times 2, 3\times 3$) | 
| **Phần II:** Đúng / Sai *(4 câu × 4 ý = 16 mệnh đề)* | 9 | Chương 1–2 | II.1 | Tính chất $\det(kA), \det(A^m - cA^n)$ hoặc hạng $r(AB), r(BA)$ | `[AUTO-CODE]` | 4 ý Đ/S về $\det$, hạng, khả nghịch | 
|  | 10 | Chương 3 | II.2 | Hệ Cramer / Hệ thuần nhất chứa $\lambda$ & số ẩn tự do | `[AUTO-CODE]` | 4 ý Đ/S về $x_i, \lambda$, ẩn tự do | 
|  | 11 | Chương 4–5 | II.3 | Ma trận chuyển cơ sở $T_{ea}, T_{ae}$ hoặc ma trận ánh xạ $A$ | `[AUTO-CODE]` | 4 ý Đ/S về cột/hàng, ảnh, song ánh | 
|  | 12 | Chương 6 | II.4 | Giá trị riêng đơn/bội, chéo hóa & tính chất vector riêng | `[AUTO-CODE]` | 4 ý Đ/S về $P_A(\lambda)$, bội, chéo hóa | 
| **Phần III:** Trả lời ngắn *(4 câu — đa kiểu UI)* | 13 | Chương 1–2 | III.1 | Giá trị định thức, hạng $r(A)$ hoặc số giá trị $x$ | `[AUTO-CODE]` | `[SCALAR]` (1 số nguyên / phân số) | 
|  | 14 | Chương 3 | III.5 / III.4 | Nghiệm tổng quát hệ 3 PT 4–5 ẩn hoặc điều kiện $\lambda$ | `[AUTO-CODE]` | `[PARAMETRIC]` (1–2 tham số) hoặc `[CONDITION]` | 
|  | 15 | Chương 4–5 | III.2 / III.3 | Ma trận chuyển cơ sở / ánh xạ hoặc tọa độ $[x]_a$ | `[AUTO-CODE]` | `[MATRIX]` ($3\times 3$, phân số) hoặc `[VECTOR]` ($\mathbb{R}^3, \mathbb{R}^4$) | 
|  | 16 | Chương 6 | III.2 / III.1 | Ma trận đường chéo đồng dạng $D$ hoặc $r(A - \lambda I)$ | `[AUTO-CODE]` | `[MATRIX]` ($3\times 3$, nguyên) hoặc `[SCALAR]` | 
| **TỔNG CỘNG** | **16 câu** | **Đủ 6 Chương** | **17 dạng** | **Cấu trúc chuẩn 8 – 4 – 4** | **\~90% AUTO-CODE** | **Phủ đủ 5 kiểu UI: SCALAR, MATRIX, VECTOR, CONDITION, PARAMETRIC** | 
