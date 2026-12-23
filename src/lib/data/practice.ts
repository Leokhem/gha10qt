import "server-only";
/**
 * Data Access Layer cho chế độ Luyện tập theo chương / dạng bài.
 *
 * Không bấm giờ, không lưu điểm: mỗi câu được sinh tất định từ một "vé"
 * { generatorId, seed, slot, difficulty, fingerprint }. Client chỉ nhận phần public của câu hỏi;
 * khi bấm "Kiểm tra", server sinh lại đúng câu đó từ vé, chấm bằng bộ chấm của
 * phòng thi rồi mới trả đáp án + lời giải. Hoạt động giống nhau ở chế độ xem
 * trước và khi đã kết nối Supabase (không cần bảng mới).
 */
import { GeneratorError, randomIndex, randomSeed } from "@/lib/generators";
import { DEFAULT_LINALG_OPTIONS, LINALG_SLUG } from "@/lib/exam/linalg-options";
import type { Difficulty } from "@/lib/math/linear-algebra/types";
import {
  PRACTICE_SLOTS,
  drawPracticeQuestion,
  findPracticeTopic,
  gradePracticeAnswer,
  loadPracticeCatalog,
  pickPracticeTopic,
  practiceScoring,
  questionFingerprint,
  stemKey,
  type PracticeCatalog,
} from "@/lib/practice/practice";
import type { PracticeCheckPayload, PracticeQuestionPayload, PracticeTicket } from "@/lib/practice/types";
import { stripAnswer } from "@/lib/questions/mapper";
import type { QuestionResponse } from "@/lib/types/question";
import { canUseEuclid } from "./auth";
import { getSubjectBySlug } from "./subjects";

/** Lỗi hiển thị được cho người dùng. */
export class PracticeError extends Error {}

/** Danh mục luyện tập theo quyền của người đang đăng nhập; null nếu môn chưa hỗ trợ. */
export async function getPracticeCatalog(slug: string): Promise<PracticeCatalog | null> {
  return loadPracticeCatalog(slug, { euclid: slug === LINALG_SLUG && (await canUseEuclid()) });
}

/** Môn phải tồn tại, đang mở và có bộ generator. `getSubjectBySlug` tự xác thực người dùng. */
async function practiceSubject(slug: string) {
  const subject = await getSubjectBySlug(slug);
  if (!subject || subject.status !== "active") throw new PracticeError("Môn học này chưa mở.");
  const catalog = await getPracticeCatalog(slug);
  if (!catalog) throw new PracticeError("Môn học này chưa hỗ trợ luyện tập theo dạng bài.");
  return { subject, catalog };
}

function resolveTopic(catalog: PracticeCatalog, generatorId: string) {
  const found = findPracticeTopic(catalog, generatorId);
  if (!found) throw new PracticeError("Dạng bài không thuộc môn học này.");
  return found;
}

/**
 * Câu luyện tập tiếp theo. Mỗi lần bấm "Sinh câu mới": seed mới từ
 * `crypto.randomBytes`, slot ngẫu nhiên (CSPRNG, xoay vòng khi phải sinh lại) để
 * phủ mọi nhánh `slot % 2` / `slot % 3` của generator, và không trùng stem với
 * `recentStemKeys` (5 câu gần nhất) — trùng thì tự sinh lại, tối đa 20 lần.
 */
export async function nextPracticeQuestion(
  slug: string,
  topicIds: string[],
  previous: string | null,
  difficulty: Difficulty,
  recentStemKeys: readonly string[] = [],
): Promise<PracticeQuestionPayload> {
  const { catalog } = await practiceSubject(slug);
  for (const id of topicIds) resolveTopic(catalog, id);

  const generatorId = pickPracticeTopic(topicIds, previous, () => randomIndex(0x100000000) / 0x100000000);
  const { generator, chapter } = resolveTopic(catalog, generatorId);
  let draw;
  try {
    draw = drawPracticeQuestion(generator, difficulty, recentStemKeys, randomSeed, randomIndex(PRACTICE_SLOTS));
  } catch (error) {
    if (error instanceof GeneratorError) {
      console.error(`[practice] ${slug}/${generatorId}:`, error.message);
      throw new PracticeError("Không sinh được câu hỏi lúc này. Bấm “Sinh câu mới” để thử lại.");
    }
    throw error;
  }

  const { question, seed, slot } = draw;
  return {
    question: stripAnswer(question),
    ticket: {
      generatorId,
      seed,
      slot,
      difficulty: generator.hasDifficulty ? difficulty : null,
      fingerprint: questionFingerprint(question),
    },
    stemKey: stemKey(question),
    topic: {
      id: generator.id,
      code: generator.code,
      title: generator.title,
      type: generator.type,
      chapterLabel: chapter.label,
      chapterTitle: chapter.title,
    },
  };
}

export async function checkPracticeAnswer(
  slug: string,
  ticket: PracticeTicket,
  response: QuestionResponse,
): Promise<PracticeCheckPayload> {
  const { subject, catalog } = await practiceSubject(slug);
  const { generator } = resolveTopic(catalog, ticket.generatorId);

  let question;
  try {
    question = generator.build(ticket.seed, ticket.difficulty ?? DEFAULT_LINALG_OPTIONS.difficulty, ticket.slot);
  } catch (error) {
    if (error instanceof GeneratorError) throw new PracticeError("Không chấm được câu này. Hãy sinh câu mới.");
    throw error;
  }
  // Generator đã được cập nhật kể từ lúc hiển thị câu → câu sinh lại không còn giống câu sinh viên thấy.
  if (questionFingerprint(question) !== ticket.fingerprint) {
    throw new PracticeError("Câu hỏi này đã được cập nhật. Hãy bấm “Sinh câu mới”.");
  }

  const result = gradePracticeAnswer(question, response, practiceScoring(subject.examConfig, question.type));
  return { result, question };
}
