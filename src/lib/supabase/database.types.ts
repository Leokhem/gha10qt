/**
 * Kiểu dữ liệu database, viết tay theo đúng định dạng `supabase gen types typescript`.
 * Sau khi liên kết project, có thể sinh lại bằng:
 *   npx supabase gen types typescript --linked > src/lib/supabase/database.types.ts
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel<Name extends string, Col extends string, Ref extends string> = {
  foreignKeyName: Name;
  columns: [Col];
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: ["id"];
};

export type Database = {
  public: {
    Tables: {
      class_whitelist: {
        Row: {
          id: string;
          email: string;
          student_id: string;
          full_name: string;
          is_activated: boolean;
          activated_at: string | null;
          auth_user_id: string | null;
          /** Được luyện Không gian Euclid — chỉ admin / service_role sửa được. */
          include_euclid: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          student_id: string;
          full_name?: string;
          is_activated?: boolean;
          activated_at?: string | null;
          auth_user_id?: string | null;
          include_euclid?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["class_whitelist"]["Insert"]>;
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          slug: string;
          name: string;
          semester: number;
          description: string;
          credits: number | null;
          status: "active" | "coming_soon";
          engine_type: "bank" | "generator" | "hybrid";
          exam_config: Json | null;
          sort_order: number;
          code: string | null;
          name_en: string | null;
          block: string | null;
          language: "vi" | "en";
          is_elective: boolean;
          elective_group: string | null;
          prerequisite_code: string | null;
          features: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          semester: number;
          description?: string;
          credits?: number | null;
          status?: "active" | "coming_soon";
          engine_type?: "bank" | "generator" | "hybrid";
          exam_config?: Json | null;
          sort_order?: number;
          code?: string | null;
          name_en?: string | null;
          block?: string | null;
          language?: "vi" | "en";
          is_elective?: boolean;
          elective_group?: string | null;
          prerequisite_code?: string | null;
          features?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["subjects"]["Insert"]>;
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          subject_id: string;
          type: "mcq" | "true_false" | "short_answer";
          short_answer_subtype: string | null;
          content: Json;
          answer_key: Json;
          solution: string;
          topic: string | null;
          difficulty: number | null;
          tags: string[];
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          subject_id: string;
          type: "mcq" | "true_false" | "short_answer";
          content: Json;
          answer_key: Json;
          solution?: string;
          topic?: string | null;
          difficulty?: number | null;
          tags?: string[];
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["questions"]["Insert"]>;
        Relationships: [Rel<"questions_subject_id_fkey", "subject_id", "subjects">];
      };
      exam_attempts: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          status: "in_progress" | "submitted";
          sections: Json;
          question_ids: string[];
          answers: Json;
          started_at: string;
          expires_at: string;
          submitted_at: string | null;
          score: number | null;
          max_score: number | null;
          result: Json | null;
          /** Phần public của các câu do generator sinh (null nếu đề bốc từ ngân hàng). */
          question_snapshot: Json | null;
          /** Đáp án + lời giải của câu sinh tự động — authenticated KHÔNG có quyền SELECT. */
          answer_snapshot: Json | null;
          /** "standard" = đề thi thử chuẩn, "chapters" = đề luyện theo chương. */
          exam_mode: "standard" | "chapters";
          /** Các chương đã chọn (rỗng với đề chuẩn). */
          chapter_keys: string[];
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id: string;
          status?: "in_progress" | "submitted";
          sections: Json;
          question_ids: string[];
          answers?: Json;
          started_at?: string;
          expires_at: string;
          submitted_at?: string | null;
          score?: number | null;
          max_score?: number | null;
          result?: Json | null;
          question_snapshot?: Json | null;
          answer_snapshot?: Json | null;
          exam_mode?: "standard" | "chapters";
          chapter_keys?: string[];
        };
        Update: Partial<Database["public"]["Tables"]["exam_attempts"]["Insert"]>;
        Relationships: [Rel<"exam_attempts_subject_id_fkey", "subject_id", "subjects">];
      };
      chat_messages: {
        Row: {
          id: string;
          room: "general" | "giai-tich" | "dai-so-tuyen-tinh";
          user_id: string;
          /** Gán bởi trigger từ class_whitelist.full_name — không nhận từ client. */
          sender_name: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room: "general" | "giai-tich" | "dai-so-tuyen-tinh";
          user_id?: string;
          sender_name?: string;
          content: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["chat_messages"]["Insert"]>;
        Relationships: [];
      };
      question_reports: {
        Row: {
          id: string;
          /** Câu trong ngân hàng (null khi báo lỗi câu do generator sinh). */
          question_id: string | null;
          /** Câu do generator sinh (nằm trong snapshot của attempt_id). */
          generated_question_id: string | null;
          generator_id: string | null;
          /** 5 cột dưới do server ghi cho câu của bộ sinh ĐSTT — authenticated KHÔNG có quyền đọc / ghi. */
          template_id: string | null;
          seed: number | null;
          difficulty: "standard_plus" | "hard" | null;
          part: "part1_mcq" | "part2_tf" | "part3_short" | null;
          is_euclid: boolean | null;
          attempt_id: string | null;
          user_id: string;
          reason: string;
          message: string;
          status: "pending" | "reviewing" | "resolved" | "rejected";
          admin_note: string | null;
          /** Ảnh chụp câu hỏi lúc báo lỗi (chứa đáp án đúng — chỉ service_role). */
          question_snapshot: Json | null;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          question_id?: string | null;
          generated_question_id?: string | null;
          generator_id?: string | null;
          template_id?: string | null;
          seed?: number | null;
          difficulty?: "standard_plus" | "hard" | null;
          part?: "part1_mcq" | "part2_tf" | "part3_short" | null;
          is_euclid?: boolean | null;
          attempt_id?: string | null;
          user_id?: string;
          reason: string;
          message?: string;
          status?: "pending" | "reviewing" | "resolved" | "rejected";
          admin_note?: string | null;
          question_snapshot?: Json | null;
          created_at?: string;
          resolved_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["question_reports"]["Insert"]>;
        Relationships: [
          Rel<"question_reports_question_id_fkey", "question_id", "questions">,
          Rel<"question_reports_attempt_id_fkey", "attempt_id", "exam_attempts">,
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
