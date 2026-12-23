/**
 * Sổ đăng ký bộ generator theo môn. Môn có `engine_type = 'generator' | 'hybrid'`
 * sẽ tra bộ generator ở đây khi bắt đầu bài thi.
 *
 * Chỉ import từ code chạy ở server (Data Access Layer): generator sinh ra cả đáp án.
 */
import { DSTT_SUITE } from "./dstt";
import { GIAI_TICH_SUITE } from "./giai-tich";
import type { GeneratorSuite } from "./types";

export const GENERATOR_SUITES: Readonly<Record<string, GeneratorSuite>> = {
  [GIAI_TICH_SUITE.subjectSlug]: GIAI_TICH_SUITE,
  [DSTT_SUITE.subjectSlug]: DSTT_SUITE,
};

export function getGeneratorSuite(subjectSlug: string): GeneratorSuite | null {
  return GENERATOR_SUITES[subjectSlug] ?? null;
}

export { assembleExam, generateQuestion, type AssembledExam, type GeneratedQuestion } from "./engine";
export { GeneratorError } from "./types";
export { createRng, randomIndex, randomSeed, uuidFromRng } from "./random";
