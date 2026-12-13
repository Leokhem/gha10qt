import "server-only";
import { SUBJECT_CATALOG } from "@/data/subjects";
import { engineTypeSchema, examBlueprintSchema, subjectFeaturesSchema, subjectLanguageSchema } from "@/lib/schemas";
import type { Database } from "@/lib/supabase/database.types";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Subject } from "@/lib/types/exam";
import { getCurrentStudent } from "./auth";

type SubjectRow = Database["public"]["Tables"]["subjects"]["Row"];

export function mapSubject(row: SubjectRow): Subject {
  const parsed = row.exam_config ? examBlueprintSchema.safeParse(row.exam_config) : null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    semester: row.semester,
    description: row.description,
    credits: row.credits,
    status: row.status,
    engineType: engineTypeSchema.catch("bank").parse(row.engine_type),
    examConfig: parsed?.success ? parsed.data : null,
    code: row.code,
    nameEn: row.name_en,
    block: row.block,
    language: subjectLanguageSchema.catch("vi").parse(row.language),
    isElective: row.is_elective,
    electiveGroup: row.elective_group,
    prerequisiteCode: row.prerequisite_code,
    features: subjectFeaturesSchema.parse(row.features),
  };
}

const previewSubjects = (): Subject[] => SUBJECT_CATALOG.map((s) => ({ ...s, id: s.slug }));

export async function getSubjects(): Promise<Subject[]> {
  await getCurrentStudent();
  if (isPreviewMode()) return previewSubjects();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("subjects")
    .select("*")
    .order("semester")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Không tải được danh sách môn học: ${error.message}`);
  return data.map(mapSubject);
}

export async function getSubjectBySlug(slug: string): Promise<Subject | null> {
  await getCurrentStudent();
  if (isPreviewMode()) return previewSubjects().find((s) => s.slug === slug) ?? null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("subjects").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Không tải được môn học: ${error.message}`);
  return data ? mapSubject(data) : null;
}
