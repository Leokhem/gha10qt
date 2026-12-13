"use client";

import { useId, type ReactNode } from "react";
import { MathText, Tex } from "@/components/math-text";
import { Icon } from "@/components/ui";
import { OP_LABEL } from "@/lib/exam/format";
import { isBlank, parseNumber } from "@/lib/grading/number";
import {
  COMPARISON_OPS,
  OPTION_KEYS,
  STATEMENT_KEYS,
  type ComparisonOp,
  type ConditionResponse,
  type ConditionSpec,
  type MatrixResponse,
  type MatrixSpec,
  type McqQuestion,
  type McqResponse,
  type ParametricResponse,
  type ParametricSpec,
  type PublicQuestion,
  type QuestionResponse,
  type ScalarResponse,
  type ScalarSpec,
  type ShortAnswerResponse,
  type ShortAnswerSpec,
  type TrueFalseQuestion,
  type TrueFalseResponse,
  type VectorResponse,
  type VectorSpec,
} from "@/lib/types/question";

type PublicOf<T> = Omit<T, "answerKey" | "solution">;

// ---------------------------------------------------------------------------
// Ô nhập số dùng chung
// ---------------------------------------------------------------------------

function NumberCell({
  value,
  onChange,
  label,
  placeholder,
  size = "md",
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  size?: "md" | "lg";
  disabled?: boolean;
}) {
  const invalid = !isBlank(value) && parseNumber(value) === null;
  return (
    <input
      type="text"
      // Không dùng inputMode="decimal": bàn phím số trên iOS không có dấu "-" và "/",
      // khiến sinh viên không gõ được số âm hay phân số a/b.
      inputMode="text"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      aria-label={label}
      aria-invalid={invalid || undefined}
      title={invalid ? "Không đọc được số này" : undefined}
      placeholder={placeholder}
      value={value}
      disabled={disabled}
      maxLength={32}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-lg border bg-white text-center font-mono text-ink tabular-nums transition-colors placeholder:text-ink-soft/40 focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none disabled:bg-paper ${
        invalid ? "border-rose-400 bg-rose-50/60" : "border-line"
      } ${size === "lg" ? "h-12 w-44 text-lg" : "h-10 w-20 text-base"}`}
    />
  );
}

/** Ngoặc tròn lớn bao quanh ma trận / vectơ cột. */
function Parens({ children }: { children: ReactNode }) {
  return (
    <div className="relative inline-block px-4 py-2">
      <span aria-hidden className="absolute inset-y-0 left-0 w-3 rounded-l-[14px] border-y-0 border-l-2 border-ink/70" />
      <span aria-hidden className="absolute inset-y-0 right-0 w-3 rounded-r-[14px] border-y-0 border-r-2 border-ink/70" />
      {children}
    </div>
  );
}

const NUMBER_HINT = "Nhập số nguyên, số thập phân (dấu phẩy hoặc chấm) hoặc phân số a/b, ví dụ -2; 0,5; 1/2; -3/4.";

// ---------------------------------------------------------------------------
// Phần I — trắc nghiệm 4 lựa chọn
// ---------------------------------------------------------------------------

export function McqInput({
  question,
  response,
  onChange,
  disabled,
}: {
  question: PublicOf<McqQuestion>;
  response: McqResponse;
  onChange: (r: McqResponse) => void;
  disabled?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="space-y-2.5" disabled={disabled}>
      <legend className="sr-only">Chọn một đáp án</legend>
      {OPTION_KEYS.map((key) => {
        const selected = response.choice === key;
        return (
          <label
            key={key}
            className={`flex cursor-pointer items-start gap-3.5 rounded-xl border px-4 py-3 transition-all has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/15 ${
              selected ? "border-brand bg-brand-soft/60 shadow-sm" : "border-line bg-white hover:border-brand/35 hover:bg-paper"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={key}
              checked={selected}
              onChange={() => onChange({ type: "mcq", choice: key })}
              className="sr-only"
            />
            <span
              className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors ${
                selected ? "border-brand bg-brand text-white" : "border-ink/25 text-ink-soft"
              }`}
            >
              {key}
            </span>
            <MathText text={question.options[key]} className="pt-0.5 font-serif text-[16.5px] leading-relaxed" />
          </label>
        );
      })}
      {response.choice && !disabled && (
        <button
          type="button"
          onClick={() => onChange({ type: "mcq", choice: null })}
          className="text-sm font-medium text-ink-soft underline-offset-2 hover:text-ink hover:underline"
        >
          Bỏ chọn
        </button>
      )}
    </fieldset>
  );
}

// ---------------------------------------------------------------------------
// Phần II — đúng/sai
// ---------------------------------------------------------------------------

export function TrueFalseInput({
  question,
  response,
  onChange,
  disabled,
}: {
  question: PublicOf<TrueFalseQuestion>;
  response: TrueFalseResponse;
  onChange: (r: TrueFalseResponse) => void;
  disabled?: boolean;
}) {
  const baseName = useId();
  const set = (key: (typeof STATEMENT_KEYS)[number], value: boolean | undefined) => {
    const values = { ...response.values };
    if (value === undefined) delete values[key];
    else values[key] = value;
    onChange({ type: "true_false", values });
  };

  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
      {STATEMENT_KEYS.map((key) => {
        const value = response.values[key];
        return (
          <fieldset key={key} disabled={disabled} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
            <legend className="sr-only">Mệnh đề {key}</legend>
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="mt-0.5 font-serif font-semibold text-brand">{key})</span>
              <MathText text={question.statements[key]} className="font-serif text-[16px] leading-relaxed" />
            </div>
            <div className="flex shrink-0 gap-1.5 self-end rounded-xl bg-paper p-1 sm:self-auto">
              {([true, false] as const).map((option) => {
                const selected = value === option;
                return (
                  <label
                    key={String(option)}
                    className={`flex h-9 min-w-16 cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/20 ${
                      selected
                        ? option
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-rose-600 text-white shadow-sm"
                        : "text-ink-soft hover:bg-white hover:text-ink"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${baseName}-${key}`}
                      checked={selected}
                      onChange={() => set(key, option)}
                      onClick={() => selected && set(key, undefined)}
                      className="sr-only"
                    />
                    {option ? "Đúng" : "Sai"}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Phần III — trả lời ngắn (5 sub-type)
// ---------------------------------------------------------------------------

function ScalarInput({ spec, response, onChange, disabled }: SubProps<ScalarSpec, ScalarResponse>) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-semibold text-ink-soft">Đáp số</span>
      <NumberCell
        size="lg"
        label="Đáp số"
        placeholder="VD: 0,5"
        value={response.value}
        disabled={disabled}
        onChange={(value) => onChange({ ...response, value })}
      />
      {spec.unit && <span className="text-ink-soft">{spec.unit}</span>}
    </div>
  );
}

function MatrixInput({ spec, response, onChange, disabled }: SubProps<MatrixSpec, MatrixResponse>) {
  const setCell = (r: number, c: number, value: string) => {
    const cells = response.cells.map((row) => row.slice());
    cells[r][c] = value;
    onChange({ ...response, cells });
  };
  return (
    <Parens>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${spec.cols}, auto)` }}>
        {Array.from({ length: spec.rows }, (_, r) =>
          Array.from({ length: spec.cols }, (_, c) => (
            <NumberCell
              key={`${r}-${c}`}
              label={`Hàng ${r + 1}, cột ${c + 1}`}
              // Ma trận đường chéo: ô ngoài đường chéo bỏ trống được hiểu là 0.
              placeholder={spec.diagonal && r !== c ? "0" : undefined}
              value={response.cells[r]?.[c] ?? ""}
              disabled={disabled}
              onChange={(v) => setCell(r, c, v)}
            />
          )),
        )}
      </div>
    </Parens>
  );
}

function VectorInput({ spec, response, onChange, disabled }: SubProps<VectorSpec, VectorResponse>) {
  const setComponent = (i: number, value: string) => {
    const components = response.components.slice();
    components[i] = value;
    onChange({ ...response, components });
  };
  const cells = Array.from({ length: spec.dimension }, (_, i) => (
    <div key={i} className="flex flex-col items-center gap-1">
      {spec.labels?.[i] && <Tex tex={spec.labels[i]} className="text-sm text-ink-soft" />}
      <NumberCell
        label={`Thành phần ${i + 1}`}
        value={response.components[i] ?? ""}
        disabled={disabled}
        onChange={(v) => setComponent(i, v)}
      />
    </div>
  ));

  if (spec.orientation === "column") {
    return (
      <Parens>
        <div className="flex flex-col gap-2">{cells}</div>
      </Parens>
    );
  }
  return (
    <div className="flex flex-wrap items-end gap-2 font-serif text-3xl text-ink/70">
      <span className="pb-1">(</span>
      {cells.map((cell, i) => (
        <div key={i} className="flex items-end gap-2">
          {cell}
          {i < cells.length - 1 && <span className="pb-1 text-2xl">,</span>}
        </div>
      ))}
      <span className="pb-1">)</span>
    </div>
  );
}

function ConditionInput({ spec, response, onChange, disabled }: SubProps<ConditionSpec, ConditionResponse>) {
  const update = (clauses: ConditionResponse["clauses"]) => onChange({ ...response, clauses });
  return (
    <div className="space-y-3">
      {response.clauses.length > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-ink-soft">Kết hợp các điều kiện bằng</span>
          <div className="flex gap-1 rounded-lg bg-paper p-1">
            {(["and", "or"] as const).map((c) => (
              <button
                key={c}
                type="button"
                disabled={disabled}
                aria-pressed={response.combinator === c}
                onClick={() => onChange({ ...response, combinator: c })}
                className={`h-8 rounded-md px-3 font-semibold transition-colors ${
                  response.combinator === c ? "bg-white text-brand shadow-sm" : "text-ink-soft hover:text-ink"
                }`}
              >
                {c === "and" ? "và" : "hoặc"}
              </button>
            ))}
          </div>
        </div>
      )}
      {response.clauses.map((clause, i) => (
        <div key={i} className="flex items-center gap-2.5">
          <Tex tex={spec.variable} className="w-6 text-center text-lg" />
          <select
            aria-label={`Phép so sánh ${i + 1}`}
            value={clause.op}
            disabled={disabled}
            onChange={(e) =>
              update(response.clauses.map((c, j) => (j === i ? { ...c, op: e.target.value as ComparisonOp } : c)))
            }
            className="h-10 rounded-lg border border-line bg-white px-2 text-center font-mono text-lg focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none"
          >
            {COMPARISON_OPS.map((op) => (
              <option key={op} value={op}>
                {OP_LABEL[op]}
              </option>
            ))}
          </select>
          <NumberCell
            label={`Giá trị ${i + 1}`}
            value={clause.value}
            disabled={disabled}
            onChange={(value) => update(response.clauses.map((c, j) => (j === i ? { ...c, value } : c)))}
          />
          {response.clauses.length > 1 && !disabled && (
            <button
              type="button"
              onClick={() => update(response.clauses.filter((_, j) => j !== i))}
              className="flex size-9 items-center justify-center rounded-lg text-ink-soft hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Xóa điều kiện ${i + 1}`}
            >
              <Icon name="x" />
            </button>
          )}
        </div>
      ))}
      {response.clauses.length < spec.maxClauses && !disabled && (
        <button
          type="button"
          onClick={() => update([...response.clauses, { op: "!=", value: "" }])}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-brand hover:bg-brand-soft"
        >
          <Icon name="plus" /> Thêm điều kiện
        </button>
      )}
    </div>
  );
}

function ParametricInput({ spec, response, onChange, disabled }: SubProps<ParametricSpec, ParametricResponse>) {
  const setCell = (r: number, c: number, value: string) => {
    const rows = response.rows.map((row) => row.slice());
    rows[r][c] = value;
    onChange({ ...response, rows });
  };
  return (
    <div className="space-y-3">
      <div className="flex items-stretch gap-3">
        <span aria-hidden className="w-3 rounded-l-[14px] border-l-2 border-ink/70" />
        <div className="space-y-2.5 py-1">
          {spec.variables.map((variable, r) => (
            <div key={variable} className="flex flex-wrap items-center gap-2">
              <Tex tex={variable} className="w-5 text-lg" />
              <span className="text-ink-soft">=</span>
              <NumberCell
                label={`${variable}: hằng số`}
                placeholder="0"
                value={response.rows[r]?.[0] ?? ""}
                disabled={disabled}
                onChange={(v) => setCell(r, 0, v)}
              />
              {spec.parameters.map((param, j) => (
                <div key={param} className="flex items-center gap-2">
                  <span className="text-ink-soft">+</span>
                  <NumberCell
                    label={`${variable}: hệ số của ${param}`}
                    placeholder="0"
                    value={response.rows[r]?.[j + 1] ?? ""}
                    disabled={disabled}
                    onChange={(v) => setCell(r, j + 1, v)}
                  />
                  <span className="text-ink-soft">·</span>
                  <Tex tex={param} className="text-lg" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="text-sm text-ink-soft">
        Với <Tex tex={`${spec.parameters.join(", ")} \\in \\mathbb{R}`} />. Ô để trống được hiểu là 0; hệ số âm thì nhập
        dấu trừ.
      </p>
    </div>
  );
}

interface SubProps<S, R> {
  spec: S;
  response: R;
  onChange: (r: R) => void;
  disabled?: boolean;
}

export function ShortAnswerInput({
  spec,
  response,
  onChange,
  disabled,
}: {
  spec: ShortAnswerSpec;
  response: ShortAnswerResponse;
  onChange: (r: ShortAnswerResponse) => void;
  disabled?: boolean;
}) {
  const common = { onChange, disabled } as const;
  let body: ReactNode = null;
  if (spec.subtype === "scalar" && response.subtype === "scalar") body = <ScalarInput spec={spec} response={response} {...common} />;
  if (spec.subtype === "matrix" && response.subtype === "matrix") body = <MatrixInput spec={spec} response={response} {...common} />;
  if (spec.subtype === "vector" && response.subtype === "vector") body = <VectorInput spec={spec} response={response} {...common} />;
  if (spec.subtype === "condition" && response.subtype === "condition")
    body = <ConditionInput spec={spec} response={response} {...common} />;
  if (spec.subtype === "parametric" && response.subtype === "parametric")
    body = <ParametricInput spec={spec} response={response} {...common} />;

  const defaultHint = spec.subtype === "condition" ? "Chọn phép so sánh và nhập giá trị." : spec.subtype === "parametric" ? null : NUMBER_HINT;
  return (
    <div className="space-y-3 rounded-xl border border-dashed border-line bg-paper/50 p-4 sm:p-5">
      <div className="overflow-x-auto overflow-y-hidden py-1">{body}</div>
      {(spec.hint || defaultHint) && (
        <p className="text-xs text-ink-soft">{[spec.hint, defaultHint].filter(Boolean).join(" · ")}</p>
      )}
    </div>
  );
}

/** Chọn ô nhập phù hợp cho câu hỏi. */
export function AnswerInput({
  question,
  response,
  onChange,
  disabled,
}: {
  question: PublicQuestion;
  response: QuestionResponse;
  onChange: (r: QuestionResponse) => void;
  disabled?: boolean;
}) {
  if (question.type === "mcq" && response.type === "mcq")
    return <McqInput question={question} response={response} onChange={onChange} disabled={disabled} />;
  if (question.type === "true_false" && response.type === "true_false")
    return <TrueFalseInput question={question} response={response} onChange={onChange} disabled={disabled} />;
  if (question.type === "short_answer" && response.type === "short_answer")
    return <ShortAnswerInput spec={question.spec} response={response} onChange={onChange} disabled={disabled} />;
  return null;
}
