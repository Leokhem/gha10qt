import "server-only";

/**
 * Ngân hàng câu hỏi mẫu (kèm đáp án) cho 2 môn đang mở.
 * Dùng để sinh `supabase/seed.sql` và cho chế độ xem trước.
 * File này chứa đáp án nên được đánh dấu `server-only`.
 */
import type {
  McqQuestion,
  OptionKey,
  ShortAnswerQuestion,
  TrueFalseQuestion,
  UnifiedQuestion,
} from "@/lib/types/question";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const tex = String.raw;

function mcq(
  n: number,
  subjectSlug: string,
  topic: string,
  stem: string,
  [A, B, C, D]: [string, string, string, string],
  correct: OptionKey,
  solution: string,
  difficulty: 1 | 2 | 3 = 1,
): McqQuestion {
  return {
    id: uuid(n),
    subjectSlug,
    type: "mcq",
    topic,
    difficulty,
    stem,
    options: { A, B, C, D },
    answerKey: { correct },
    solution,
  };
}

function tf(
  n: number,
  subjectSlug: string,
  topic: string,
  stem: string,
  statements: [string, boolean][],
  solution: string,
  difficulty: 1 | 2 | 3 = 2,
): TrueFalseQuestion {
  const [a, b, c, d] = statements;
  return {
    id: uuid(n),
    subjectSlug,
    type: "true_false",
    topic,
    difficulty,
    stem,
    statements: { a: a[0], b: b[0], c: c[0], d: d[0] },
    answerKey: { correct: { a: a[1], b: b[1], c: c[1], d: d[1] } },
    solution,
  };
}

function short(
  n: number,
  subjectSlug: string,
  topic: string,
  stem: string,
  spec: ShortAnswerQuestion["spec"],
  answerKey: ShortAnswerQuestion["answerKey"],
  solution: string,
  difficulty: 1 | 2 | 3 = 2,
): ShortAnswerQuestion {
  return {
    id: uuid(n),
    subjectSlug,
    type: "short_answer",
    topic,
    difficulty,
    stem,
    spec,
    answerKey,
    solution,
  } as ShortAnswerQuestion;
}

// ---------------------------------------------------------------------------
// Giải tích
// ---------------------------------------------------------------------------

const GT = "giai-tich";

const giaiTich: UnifiedQuestion[] = [
  mcq(101, GT, "Giới hạn", tex`Giá trị của $\displaystyle\lim_{x \to 0} \frac{\sin 3x}{x}$ bằng`,
    ["$0$", "$1$", "$3$", tex`$\dfrac{1}{3}$`], "C",
    tex`Ta có $\dfrac{\sin 3x}{x} = 3 \cdot \dfrac{\sin 3x}{3x} \to 3 \cdot 1 = 3$ khi $x \to 0$.`),
  mcq(102, GT, "Đạo hàm", tex`Đạo hàm của hàm số $f(x) = x^2 e^x$ là`,
    [tex`$2x e^x$`, tex`$(x^2 + 2x)e^x$`, tex`$x^2 e^x$`, tex`$(x^2 + 2)e^x$`], "B",
    tex`Theo quy tắc đạo hàm của tích: $f'(x) = 2x e^x + x^2 e^x = (x^2 + 2x)e^x$.`),
  mcq(103, GT, "Tích phân", tex`Tích phân $\displaystyle\int_0^1 2x \, dx$ bằng`,
    ["$0$", tex`$\dfrac{1}{2}$`, "$1$", "$2$"], "C",
    tex`$\displaystyle\int_0^1 2x\,dx = \left[x^2\right]_0^1 = 1$.`),
  mcq(104, GT, "Cực trị", tex`Hàm số $f(x) = x^3 - 3x$ đạt cực đại tại`,
    ["$x = -1$", "$x = 0$", "$x = 1$", "$x = 3$"], "A",
    tex`$f'(x) = 3x^2 - 3 = 0 \iff x = \pm 1$. Vì $f''(x) = 6x$ nên $f''(-1) = -6 < 0$: hàm đạt cực đại tại $x = -1$.`, 2),
  mcq(105, GT, "Chuỗi số", "Chuỗi số nào sau đây hội tụ?",
    [tex`$\displaystyle\sum_{n=1}^{\infty} \frac{1}{n}$`, tex`$\displaystyle\sum_{n=1}^{\infty} \frac{1}{\sqrt{n}}$`,
     tex`$\displaystyle\sum_{n=1}^{\infty} \frac{1}{n^2}$`, tex`$\displaystyle\sum_{n=1}^{\infty} (-1)^n$`], "C",
    tex`Chuỗi $\sum \frac{1}{n^p}$ hội tụ khi và chỉ khi $p > 1$, nên chỉ $\sum \frac{1}{n^2}$ hội tụ. Chuỗi $\sum (-1)^n$ phân kỳ vì số hạng tổng quát không dần về $0$.`, 2),
  mcq(106, GT, "Giới hạn", tex`Giá trị của $\displaystyle\lim_{x \to +\infty} \left(1 + \frac{2}{x}\right)^{x}$ bằng`,
    ["$1$", "$e$", "$e^2$", tex`$+\infty$`], "C",
    tex`$\left(1 + \frac{2}{x}\right)^{x} = \left[\left(1 + \frac{2}{x}\right)^{x/2}\right]^{2} \to e^2$.`, 2),

  tf(111, GT, "Khảo sát hàm số", tex`Cho hàm số $f(x) = \ln(x^2 + 1)$. Xét tính đúng sai của các mệnh đề sau.`,
    [
      [tex`Tập xác định của $f$ là $\mathbb{R}$.`, true],
      [tex`$f'(x) = \dfrac{2x}{x^2 + 1}$.`, true],
      [tex`$f$ đồng biến trên $\mathbb{R}$.`, false],
      [tex`Giá trị nhỏ nhất của $f$ trên $\mathbb{R}$ bằng $0$.`, true],
    ],
    tex`a) $x^2 + 1 > 0$ với mọi $x$ nên TXĐ là $\mathbb{R}$ — **Đúng**.

b) $f'(x) = \dfrac{(x^2+1)'}{x^2+1} = \dfrac{2x}{x^2+1}$ — **Đúng**.

c) $f'(x) < 0$ khi $x < 0$ nên $f$ nghịch biến trên $(-\infty; 0)$ — **Sai**.

d) $f(x) \ge \ln 1 = 0$, dấu bằng tại $x = 0$ — **Đúng**.`),
  tf(112, GT, "Tích phân", "Xét tính đúng sai của các mệnh đề sau về tích phân.",
    [
      [tex`Đặt $t = \sin x$ thì $\displaystyle\int_0^{\pi/2} \sin x \cos x\,dx = \int_0^1 t\,dt$.`, true],
      [tex`$\displaystyle\int_0^{\pi/2} \sin x \cos x\,dx = \frac{1}{2}$.`, true],
      [tex`$\displaystyle\int_0^{\pi} \sin x\,dx = 0$.`, false],
      [tex`$\displaystyle\int_{-1}^{1} x^3\,dx = 0$.`, true],
    ],
    tex`a) $dt = \cos x\,dx$, cận $x = 0 \to t = 0$, $x = \frac{\pi}{2} \to t = 1$ — **Đúng**.

b) $\displaystyle\int_0^1 t\,dt = \frac{1}{2}$ — **Đúng**.

c) $\displaystyle\int_0^{\pi} \sin x\,dx = [-\cos x]_0^{\pi} = 2$ — **Sai**.

d) $x^3$ là hàm lẻ, cận đối xứng nên tích phân bằng $0$ — **Đúng**.`),

  short(121, GT, "Giới hạn", tex`Tính $\displaystyle\lim_{x \to 0} \frac{e^{2x} - 1}{x}$.`,
    { subtype: "scalar" }, { subtype: "scalar", value: 2 },
    tex`$\dfrac{e^{2x} - 1}{x} = 2 \cdot \dfrac{e^{2x} - 1}{2x} \to 2$ khi $x \to 0$.`, 1),
  short(122, GT, "Tích phân", tex`Tính $\displaystyle\int_1^{e} \frac{\ln x}{x}\,dx$.`,
    { subtype: "scalar", hint: "Có thể nhập phân số, ví dụ 1/2" }, { subtype: "scalar", value: 0.5 },
    tex`Đặt $u = \ln x$, $du = \frac{dx}{x}$: $\displaystyle\int_0^1 u\,du = \frac{1}{2}$.`),
  short(123, GT, "Đơn điệu", tex`Tìm tất cả giá trị của tham số $m$ để hàm số $f(x) = x^3 - 3x^2 + mx + 1$ đồng biến trên $\mathbb{R}$.`,
    { subtype: "condition", variable: "m", maxClauses: 2 },
    { subtype: "condition", combinator: "and", clauses: [{ op: ">=", value: 3 }] },
    tex`$f'(x) = 3x^2 - 6x + m \ge 0\ \forall x \iff \Delta' = 9 - 3m \le 0 \iff m \ge 3$.`),
  short(124, GT, "Đường cong tham số", tex`Viết phương trình tham số của tiếp tuyến với đường cong $\vec r(t) = (t,\ t^2,\ t^3)$ tại điểm ứng với $t = 1$.`,
    { subtype: "parametric", variables: ["x", "y", "z"], parameters: ["s"], hint: "Mọi cách tham số hóa đúng đều được chấp nhận" },
    { subtype: "parametric", point: [1, 1, 1], directions: [[1, 2, 3]] },
    tex`Tiếp điểm $\vec r(1) = (1, 1, 1)$, vectơ chỉ phương $\vec r\,'(1) = (1, 2t, 3t^2)\big|_{t=1} = (1, 2, 3)$.

Tiếp tuyến: $x = 1 + s$, $y = 1 + 2s$, $z = 1 + 3s$.`, 3),
  short(125, GT, "Hàm nhiều biến", tex`Cho $f(x, y) = x^2 y + y^3$. Tìm vectơ gradient $\nabla f(1, 2)$.`,
    { subtype: "vector", dimension: 2, labels: [tex`f'_x`, tex`f'_y`] },
    { subtype: "vector", value: [4, 13] },
    tex`$f'_x = 2xy$, $f'_y = x^2 + 3y^2$. Tại $(1, 2)$: $\nabla f = (4,\ 13)$.`),
];

// ---------------------------------------------------------------------------
// Đại số tuyến tính
// ---------------------------------------------------------------------------

const DS = "dai-so-tuyen-tinh";

const daiSo: UnifiedQuestion[] = [
  mcq(201, DS, "Định thức", tex`Định thức của ma trận $A = \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}$ bằng`,
    ["$-2$", "$2$", "$10$", "$-10$"], "A",
    tex`$\det A = 1 \cdot 4 - 2 \cdot 3 = -2$.`),
  mcq(202, DS, "Hạng ma trận", tex`Hạng của ma trận $\begin{pmatrix} 1 & 2 & 3 \\ 2 & 4 & 6 \\ 1 & 0 & 1 \end{pmatrix}$ bằng`,
    ["$1$", "$2$", "$3$", "$0$"], "B",
    tex`Hàng 2 bằng 2 lần hàng 1, còn hàng 1 và hàng 3 không tỉ lệ nên hạng bằng $2$.`),
  mcq(203, DS, "Định thức", tex`Cho $A$ là ma trận vuông cấp $3$ khả nghịch với $\det A = 2$. Giá trị của $\det\left(2A^{-1}\right)$ là`,
    ["$1$", "$4$", "$16$", tex`$\dfrac{1}{4}$`], "B",
    tex`$\det(2A^{-1}) = 2^3 \det(A^{-1}) = 8 \cdot \dfrac{1}{2} = 4$.`, 2),
  mcq(204, DS, "Trị riêng", tex`Các giá trị riêng của ma trận $\begin{pmatrix} 2 & 1 \\ 0 & 3 \end{pmatrix}$ là`,
    [tex`$2$ và $3$`, tex`$1$ và $3$`, tex`$2$ và $1$`, tex`$0$ và $5$`], "A",
    "Ma trận tam giác trên có giá trị riêng là các phần tử trên đường chéo chính: $2$ và $3$."),
  mcq(205, DS, "Hệ phương trình", tex`Hệ phương trình thuần nhất $AX = 0$ với $A$ là ma trận cỡ $3 \times 5$`,
    ["luôn có nghiệm không tầm thường", "chỉ có nghiệm tầm thường", "vô nghiệm", "có đúng hai nghiệm"], "A",
    tex`$\operatorname{rank} A \le 3 < 5$ = số ẩn, nên hệ có vô số nghiệm, trong đó có nghiệm không tầm thường.`, 2),
  mcq(206, DS, "Không gian vectơ", tex`Số chiều của không gian con $W = \{(x, y, z) \in \mathbb{R}^3 : x + y + z = 0\}$ là`,
    ["$1$", "$2$", "$3$", "$0$"], "B",
    tex`$W$ là không gian nghiệm của một phương trình thuần nhất hạng $1$ với $3$ ẩn nên $\dim W = 3 - 1 = 2$.`),
  mcq(207, DS, "Ma trận", tex`Cho $A = \begin{pmatrix} 1 & 2 \\ 0 & 1 \end{pmatrix}$. Ma trận $A^2$ bằng`,
    [tex`$\begin{pmatrix} 1 & 4 \\ 0 & 1 \end{pmatrix}$`, tex`$\begin{pmatrix} 1 & 2 \\ 0 & 1 \end{pmatrix}$`,
     tex`$\begin{pmatrix} 1 & 4 \\ 0 & 2 \end{pmatrix}$`, tex`$\begin{pmatrix} 2 & 4 \\ 0 & 2 \end{pmatrix}$`], "A",
    tex`$A^2 = \begin{pmatrix} 1 & 2 \\ 0 & 1 \end{pmatrix}\begin{pmatrix} 1 & 2 \\ 0 & 1 \end{pmatrix} = \begin{pmatrix} 1 \cdot 1 + 2 \cdot 0 & 1 \cdot 2 + 2 \cdot 1 \\ 0 & 1 \end{pmatrix} = \begin{pmatrix} 1 & 4 \\ 0 & 1 \end{pmatrix}$.`),
  mcq(208, DS, "Hệ phương trình", tex`Hệ phương trình $\begin{cases} x + 2y = 3 \\ 2x + 4y = m \end{cases}$ có vô số nghiệm khi và chỉ khi`,
    ["$m = 6$", tex`$m \ne 6$`, "$m = 3$", "$m = 0$"], "A",
    tex`Phương trình thứ hai có vế trái gấp đôi phương trình thứ nhất, nên hệ có vô số nghiệm $\iff m = 2 \cdot 3 = 6$ (khi $m \ne 6$ hệ vô nghiệm).`, 2),

  tf(211, DS, "Trị riêng", tex`Cho ma trận $A = \begin{pmatrix} 1 & 2 \\ 2 & 1 \end{pmatrix}$. Xét tính đúng sai của các mệnh đề sau.`,
    [
      [tex`$A$ là ma trận đối xứng.`, true],
      [tex`$\det A = -3$.`, true],
      [tex`Các giá trị riêng của $A$ là $3$ và $-1$.`, true],
      [tex`$A$ không chéo hóa được.`, false],
    ],
    tex`a) $A^T = A$ — **Đúng**.

b) $\det A = 1 - 4 = -3$ — **Đúng**.

c) $\det(A - \lambda I) = (1 - \lambda)^2 - 4 = 0 \iff \lambda = 3$ hoặc $\lambda = -1$ — **Đúng**.

d) $A$ có hai giá trị riêng phân biệt (và là ma trận đối xứng thực) nên chéo hóa được — **Sai**.`),
  tf(212, DS, "Độc lập tuyến tính", tex`Trong $\mathbb{R}^3$ cho $u_1 = (1, 1, 0)$, $u_2 = (0, 1, 1)$, $u_3 = (1, 2, 1)$. Xét tính đúng sai của các mệnh đề sau.`,
    [
      [tex`$u_3 = u_1 + u_2$.`, true],
      [tex`Hệ $\{u_1, u_2, u_3\}$ độc lập tuyến tính.`, false],
      [tex`$\dim \operatorname{span}\{u_1, u_2\} = 2$.`, true],
      [tex`$\{u_1, u_2, (0, 0, 1)\}$ là một cơ sở của $\mathbb{R}^3$.`, true],
    ],
    tex`a) $(1,1,0) + (0,1,1) = (1,2,1)$ — **Đúng**.

b) Vì $u_3 = u_1 + u_2$ nên hệ phụ thuộc tuyến tính — **Sai**.

c) $u_1, u_2$ không tỉ lệ nên độc lập, span có chiều $2$ — **Đúng**.

d) $\det\begin{pmatrix} 1 & 1 & 0 \\ 0 & 1 & 1 \\ 0 & 0 & 1 \end{pmatrix} = 1 \ne 0$ — **Đúng**.`),
  tf(213, DS, "Định thức", tex`Cho $A, B$ là các ma trận vuông cấp $3$ với $\det A = 2$, $\det B = -1$. Xét tính đúng sai của các mệnh đề sau.`,
    [
      [tex`$\det(AB) = -2$.`, true],
      [tex`$\det(A + B) = 1$.`, false],
      [tex`$\det(3A) = 6$.`, false],
      [tex`$\det\left(A^T B^{-1}\right) = -2$.`, true],
    ],
    tex`a) $\det(AB) = \det A \cdot \det B = -2$ — **Đúng**.

b) Định thức không cộng tính: nói chung $\det(A + B) \ne \det A + \det B$ (ví dụ $A = \operatorname{diag}(2, 1, 1)$, $B = \operatorname{diag}(-1, 1, 1)$ cho $\det(A + B) = 4$) — **Sai**.

c) $\det(3A) = 3^3 \det A = 54$ — **Sai**.

d) $\det\left(A^T B^{-1}\right) = \det A \cdot \dfrac{1}{\det B} = -2$ — **Đúng**.`),
  tf(214, DS, "Hệ phương trình", tex`Cho hệ phương trình $\begin{cases} x + y + z = 3 \\ x + 2y + 3z = 6 \\ 2x + 3y + 4z = 9 \end{cases}$. Xét tính đúng sai của các mệnh đề sau.`,
    [
      [tex`Hạng của ma trận hệ số bằng $2$.`, true],
      [tex`Hệ có nghiệm duy nhất.`, false],
      [tex`$(x, y, z) = (1, 1, 1)$ là một nghiệm của hệ.`, true],
      [tex`Không gian nghiệm của hệ thuần nhất tương ứng có số chiều bằng $2$.`, false],
    ],
    tex`a) Hàng 3 bằng tổng hàng 1 và hàng 2; hàng 1, hàng 2 không tỉ lệ nên hạng bằng $2$ — **Đúng**.

b) Hạng ma trận hệ số $= 2 <$ số ẩn $3$ (và hệ tương thích) nên hệ có vô số nghiệm — **Sai**.

c) $1 + 1 + 1 = 3$, $1 + 2 + 3 = 6$, $2 + 3 + 4 = 9$ — **Đúng**.

d) Số chiều không gian nghiệm $= 3 - 2 = 1$ — **Sai**.`),

  short(221, DS, "Ma trận nghịch đảo", tex`Tìm ma trận nghịch đảo của $A = \begin{pmatrix} 2 & 1 \\ 5 & 3 \end{pmatrix}$.`,
    { subtype: "matrix", rows: 2, cols: 2 },
    { subtype: "matrix", value: [[3, -1], [-5, 2]] },
    tex`$\det A = 6 - 5 = 1$, nên $A^{-1} = \dfrac{1}{\det A}\begin{pmatrix} 3 & -1 \\ -5 & 2 \end{pmatrix} = \begin{pmatrix} 3 & -1 \\ -5 & 2 \end{pmatrix}$.`, 1),
  short(222, DS, "Vectơ riêng", tex`Tìm một vectơ riêng của $A = \begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$ ứng với giá trị riêng $\lambda = 3$.`,
    { subtype: "vector", dimension: 2, orientation: "column", hint: "Mọi vectơ khác 0 cùng phương đều được chấp nhận" },
    { subtype: "vector", value: [1, 1], acceptScalarMultiple: true },
    tex`$(A - 3I)X = 0 \iff \begin{pmatrix} -1 & 1 \\ 1 & -1 \end{pmatrix}\begin{pmatrix} x \\ y \end{pmatrix} = 0 \iff x = y$. Chọn $X = (1, 1)^T$.`),
  short(223, DS, "Hệ phương trình", tex`Giải hệ phương trình $\begin{cases} x + y + z = 1 \\ x - y + 3z = 3 \end{cases}$ và viết nghiệm tổng quát dưới dạng tham số.`,
    { subtype: "parametric", variables: ["x", "y", "z"], parameters: ["t"], hint: "Ô trống được hiểu là 0" },
    { subtype: "parametric", point: [2, -1, 0], directions: [[-2, 1, 1]] },
    tex`Trừ hai phương trình: $2y - 2z = -2 \Rightarrow y = z - 1$. Thế vào: $x = 1 - y - z = 2 - 2z$.

Đặt $z = t$: $\;x = 2 - 2t,\; y = -1 + t,\; z = t$.`, 2),
  short(224, DS, "Hệ phương trình", tex`Tìm $m$ để hệ $\begin{cases} x + my = 1 \\ mx + 4y = 2 \end{cases}$ có nghiệm duy nhất.`,
    { subtype: "condition", variable: "m", maxClauses: 2 },
    { subtype: "condition", combinator: "and", clauses: [{ op: "!=", value: 2 }, { op: "!=", value: -2 }] },
    tex`Hệ có nghiệm duy nhất $\iff D = \begin{vmatrix} 1 & m \\ m & 4 \end{vmatrix} = 4 - m^2 \ne 0 \iff m \ne 2$ và $m \ne -2$.`),
  short(225, DS, "Định thức", tex`Tính định thức $\begin{vmatrix} 1 & 2 & 0 \\ 0 & 1 & 3 \\ 2 & 0 & 1 \end{vmatrix}$.`,
    { subtype: "scalar" }, { subtype: "scalar", value: 13 },
    tex`Khai triển theo hàng 1: $1 \cdot (1 - 0) - 2 \cdot (0 - 6) + 0 = 1 + 12 = 13$.`, 1),
];

export const SAMPLE_QUESTIONS: UnifiedQuestion[] = [...giaiTich, ...daiSo];
