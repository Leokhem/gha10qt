import "server-only";
/**
 * Data Access Layer cho chế độ Luyện tập theo chương / dạng bài.
 *
 * Không bấm giờ, không lưu điểm: mỗi câu được sinh tất định từ một "vé"
 * { generatorId, seed, fingerprint }. Client chỉ nhận phần public của câu hỏi;
 * khi bấm "Kiểm tra", server sinh lại đúng câu đó từ vé, chấm bằng bộ chấm của
 * phòng thi rồi mới trả đáp án + lời giải. Hoạt động giống nhau ở chế độ xem
 * trước và khi đã kết nối Supabase (không cần bảng mới).
 */
import { GeneratorError, randomIndex, randomSeed } from "@/lib/generators";
import {
  PRACTICE_SLOTS,
  buildPracticeQuestion,
  drawPracticeQuestion,
  findPracticeTopic,
  gradePracticeAnswer,
  pickPracticeTopic,
  practiceChapters,
  practiceScoring,
  questionFingerprint,
  stemKey,
} from "@/lib/practice/practice";
import type { PracticeCheckPayload, PracticeQuestionPayload, PracticeTicket } from "@/lib/practice/types";
import { stripAnswer } from "@/lib/questions/mapper";
import type { QuestionResponse } from "@/lib/types/question";
import { getSubjectBySlug } from "./subjects";

/** Lỗi hiển thị được cho người dùng. */
export class PracticeError extends Error {}

/** Môn phải tồn tại, đang mở và có bộ generator. `getSubjectBySlug` tự xác thực người dùng. */
async function practiceSubject(slug: string) {
  const subject = await getSubjectBySlug(slug);
  if (!subject || subject.status !== "active") throw new PracticeError("Môn học này chưa mở.");
  if (!practiceChapters(slug)) throw new PracticeError("Môn học này chưa hỗ trợ luyện tập theo dạng bài.");
  return subject;
}

function resolveTopic(slug: string, generatorId: string) {
  const found = findPracticeTopic(slug, generatorId);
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
  recentStemKeys: readonly string[] = [],
): Promise<PracticeQuestionPayload> {
  await practiceSubject(slug);
  for (const id of topicIds) resolveTopic(slug, id);

  const generatorId = pickPracticeTopic(topicIds, previous, () => randomIndex(0x100000000) / 0x100000000);
  const { generator, chapter } = resolveTopic(slug, generatorId);
  let draw;
  try {
    draw = drawPracticeQuestion(slug, generator, recentStemKeys, randomSeed, randomIndex(PRACTICE_SLOTS));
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
    ticket: { generatorId, seed, slot, fingerprint: questionFingerprint(question) },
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
  const subject = await practiceSubject(slug);
  const { generator } = resolveTopic(slug, ticket.generatorId);

  let question;
  try {
    question = buildPracticeQuestion(slug, generator, ticket.seed, ticket.slot);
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
