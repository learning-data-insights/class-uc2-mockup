/**
 * Duplication flags: the two pairwise rules as first specified for UC2. The criteria
 * are expected to change; the screens depend only on the shape (a list of pairs, each
 * with what the two share).
 *
 * Every assessment in a district is compared with every other one. A pair is a
 *   likely duplicate   when the two share at least one grade, test the same subject, are
 *                      required of at least one of the same student groups, share at least
 *                      one use, and share at least one assessment type;
 *   possible overlap   when the first four hold and the types differ.
 * One assessment can sit in several pairs, so there can be more pairs than flagged
 * assessments. Pure functions: no sample data, no React.
 */

export type RequiredBy = "state" | "district" | "school" | "teacher";

export type DupAssessment = {
  id: string;
  name: string;
  /** subject_tested code (data/dictionary/values.csv). */
  subject: string;
  /** grade_level codes: k, g1 … g8. */
  grades: string[];
  /** student_population_required codes. */
  students: string[];
  /** assessment_use codes. */
  uses: string[];
  /** assessment_type codes. */
  types: string[];
  requiredBy: RequiredBy;
  /** Testing windows as the calendar states them. Context only: not part of the rule. */
  windows: string;
  /** Duration × administrations, per student per year. Context only. */
  minutesPerYear: number | null;
  vendor: string | null;
  annualCostUsd: number | null;
};

export type FlagKind = "likely_duplicate" | "possible_overlap";

export type FlaggedPair = {
  id: string;
  kind: FlagKind;
  a: DupAssessment;
  b: DupAssessment;
  sharedGrades: string[];
  sharedStudents: string[];
  sharedUses: string[];
  /** Empty for a possible overlap. */
  sharedTypes: string[];
};

const both = (x: string[], y: string[]) => x.filter((v) => y.includes(v));

export const pairId = (aId: string, bId: string) => `${aId}~${bId}`;

/** Compare two assessments; null when the pair is not flagged. */
export function comparePair(a: DupAssessment, b: DupAssessment): FlaggedPair | null {
  if (a.id === b.id || a.subject !== b.subject) return null;
  const sharedGrades = both(a.grades, b.grades);
  const sharedStudents = both(a.students, b.students);
  const sharedUses = both(a.uses, b.uses);
  if (!sharedGrades.length || !sharedStudents.length || !sharedUses.length) return null;
  const sharedTypes = both(a.types, b.types);
  return {
    id: pairId(a.id, b.id),
    kind: sharedTypes.length ? "likely_duplicate" : "possible_overlap",
    a,
    b,
    sharedGrades,
    sharedStudents,
    sharedUses,
    sharedTypes,
  };
}

/** Every flagged pair in the inventory: likely duplicates first, then inventory order. */
export function flagPairs(inventory: DupAssessment[]): FlaggedPair[] {
  const pairs: FlaggedPair[] = [];
  for (let i = 0; i < inventory.length; i++) {
    for (let j = i + 1; j < inventory.length; j++) {
      const pair = comparePair(inventory[i], inventory[j]);
      if (pair) pairs.push(pair);
    }
  }
  return pairs.sort((x, y) => Number(y.kind === "likely_duplicate") - Number(x.kind === "likely_duplicate"));
}

export type FlagSummary = {
  assessments: number;
  flagged: number;
  pairs: number;
  likely: number;
  overlap: number;
  /** n × (n − 1) / 2: how many comparisons were made. */
  comparisons: number;
};

export function summarize(inventory: DupAssessment[], pairs: FlaggedPair[]): FlagSummary {
  const flagged = new Set(pairs.flatMap((p) => [p.a.id, p.b.id]));
  const likely = pairs.filter((p) => p.kind === "likely_duplicate").length;
  return {
    assessments: inventory.length,
    flagged: flagged.size,
    pairs: pairs.length,
    likely,
    overlap: pairs.length - likely,
    comparisons: (inventory.length * (inventory.length - 1)) / 2,
  };
}

/** Both are state requirements: the district cannot retire either, so there is little to decide. */
export const bothStateRequired = (pair: FlaggedPair) => pair.a.requiredBy === "state" && pair.b.requiredBy === "state";

/** How much of the two grade spans is shared: 1 of 9 is a much lighter overlap than 6 of 6. */
export function gradeOverlap(pair: FlaggedPair): { shared: number; total: number } {
  return { shared: pair.sharedGrades.length, total: new Set([...pair.a.grades, ...pair.b.grades]).size };
}

/** "1 of 9 grades". */
export function gradeOverlapLabel(pair: FlaggedPair): string {
  const { shared, total } = gradeOverlap(pair);
  return `${shared} of ${total} ${total === 1 ? "grade" : "grades"}`;
}

/** The other assessment in a pair. */
export const partner = (pair: FlaggedPair, id: string) => (pair.a.id === id ? pair.b : pair.a);

/* ── Labels ─────────────────────────────────────────────────────────────────────── */

export const GRADE_ORDER = ["k", "g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8"];
const gradeLabel = (code: string) => (code === "k" ? "K" : code.replace(/^g/, ""));

/** ["k","g1","g2","g5"] → "K–2, 5". */
export function gradeRange(codes: string[]): string {
  const idx = codes.map((c) => GRADE_ORDER.indexOf(c)).filter((i) => i >= 0).sort((x, y) => x - y);
  const runs: string[] = [];
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    const from = gradeLabel(GRADE_ORDER[idx[i]]);
    const to = gradeLabel(GRADE_ORDER[idx[j]]);
    runs.push(j === i ? from : j === i + 1 ? `${from}, ${to}` : `${from}–${to}`);
    i = j + 1;
  }
  return runs.join(", ") || "—";
}

export const SUBJECT_SHORT: Record<string, string> = {
  ela_literacy: "ELA",
  math: "Math",
  science: "Science",
  social_studies: "Social Studies",
  english_language_proficiency: "ELP",
  other: "Other",
};

export const STUDENT_LABEL: Record<string, string> = {
  all_students: "All students",
  english_learners: "English learners",
  dual_language: "Dual language programs",
  accelerated_gifted: "Accelerated or gifted",
  prior_low_performance: "Scored low on a prior assessment",
  disabilities: "Students with disabilities",
  other: "Other",
};

export const USE_LABEL: Record<string, string> = {
  student_identification: "Student identification",
  placement_readiness_entry: "Placement",
  instructional_utility: "Instructional utility",
  progress_monitoring: "Progress monitoring",
  iep_504_progress_monitoring: "IEP/504 progress monitoring",
  policy_program_planning: "Policy or program planning",
  teacher_evaluation: "Teacher evaluation",
  certify_learning: "Certify learning",
  accountability: "Accountability",
  other: "Other",
};

export const TYPE_LABEL: Record<string, string> = {
  screener: "Screener",
  diagnostic: "Diagnostic",
  formative: "Formative",
  interim: "Interim",
  summative: "Summative",
  other: "Other",
};

export const REQUIRED_BY_LABEL: Record<RequiredBy, string> = {
  state: "State",
  district: "District",
  school: "School",
  teacher: "Teacher",
};

export const KIND_LABEL: Record<FlagKind, string> = {
  likely_duplicate: "Likely duplicate",
  possible_overlap: "Possible overlap",
};

export const labels = (codes: string[], map: Record<string, string>) => codes.map((c) => map[c] ?? c);

/** "Meridian Growth (ELA)": the memo's way of naming one subject's form. */
export const displayName = (a: DupAssessment) => `${a.name} (${SUBJECT_SHORT[a.subject] ?? a.subject})`;

/* ── Decisions ──────────────────────────────────────────────────────────────────── */

export type Outcome = "keep_both" | "consolidate" | "fix_inventory" | "revisit";

export type Decision = {
  outcome: Outcome;
  /** keep_both: why the two are not a duplicate (KEEP_REASONS codes). */
  reasons: string[];
  /** consolidate: the assessment that stays. */
  keepId: string | null;
  /** fix_inventory: the criteria whose recorded value is wrong (CRITERIA keys). */
  wrongFields: string[];
  /** Answers to the follow-up questions (FOLLOW_UPS keys). Unanswered ones are absent. */
  answers?: Answers;
  note: string;
  by: string;
  /** ISO date. */
  at: string;
};

export type Answer = "yes" | "no" | "unsure";
export type Answers = Record<string, Answer>;

/** The follow-up questions asked of every flagged pair. The wording is fixed, not generated. */
export const FOLLOW_UPS: { key: string; question: string }[] = [
  { key: "students", question: "In practice, do the same students take both?" },
  { key: "decisions", question: "Are the results of both used for the same decisions?" },
  { key: "droppable", question: "Could one be dropped without losing information someone relies on?" },
];

export const ANSWER_LABEL: Record<Answer, string> = { yes: "Yes", no: "No", unsure: "Not sure" };

/** Where the answers point, as a prompt for the person deciding; null when they do not point anywhere yet. */
/** `reasons` are the keep-both reasons the answers already give (KEEP_REASONS keys). */
export function suggestOutcome(pair: FlaggedPair, answers: Answers): { outcome: Outcome; why: string; reasons?: string[] } | null {
  if (answers.students === "no") return { outcome: "keep_both", why: "different students take each one", reasons: ["students"] };
  if (answers.decisions === "no") return { outcome: "keep_both", why: "the results are used for different decisions", reasons: ["purpose"] };
  if (answers.droppable === "no") return { outcome: "keep_both", why: "each gives information someone relies on" };
  if (FOLLOW_UPS.every((q) => answers[q.key] === "yes")) {
    return bothStateRequired(pair)
      ? { outcome: "keep_both", why: "both are required by the state, so neither is the district's to retire", reasons: ["required"] }
      : { outcome: "consolidate", why: "the same students take both for the same decisions, and one could go" };
  }
  if (FOLLOW_UPS.some((q) => answers[q.key] === "unsure")) return { outcome: "revisit", why: "there is something to find out first" };
  return null;
}

export const OUTCOMES: { key: Outcome; label: string; hint: string }[] = [
  { key: "keep_both", label: "Keep both", hint: "They do different jobs. The flag is closed with your reason." },
  { key: "consolidate", label: "Consolidate", hint: "One of them can go. Choose the one that stays." },
  { key: "fix_inventory", label: "The inventory is wrong", hint: "A recorded value caused the flag. Once it is corrected in the table view, the flag is checked again." },
  { key: "revisit", label: "Decide later", hint: "Park it with a note. It stays on the list as open." },
];

export const KEEP_REASONS: { key: string; label: string }[] = [
  { key: "required", label: "One is required by the state" },
  { key: "students", label: "Different students in practice" },
  { key: "purpose", label: "Used for different decisions" },
  { key: "content", label: "Different content within the subject" },
  { key: "timing", label: "Given at different points in the year" },
  { key: "other", label: "Other (say why in the note)" },
];

export const CRITERIA: { key: string; label: string }[] = [
  { key: "grades", label: "Grades" },
  { key: "subject", label: "Subject" },
  { key: "students", label: "Students" },
  { key: "uses", label: "Used for" },
  { key: "types", label: "Type" },
];

/** A decision closes the flag unless it only parks it. */
export const isOpen = (d: Decision | undefined) => !d || d.outcome === "revisit";

/** What the form still needs before it can be saved; null when it is complete. */
export function missingFromDecision(d: Pick<Decision, "outcome" | "reasons" | "keepId" | "wrongFields" | "note">): string | null {
  if (d.outcome === "keep_both") {
    if (!d.reasons.length) return "Choose at least one reason for keeping both.";
    if (d.reasons.includes("other") && !d.note.trim()) return "Say why in the note.";
  }
  if (d.outcome === "consolidate" && !d.keepId) return "Choose the assessment that stays.";
  if (d.outcome === "fix_inventory" && !d.wrongFields.length) return "Choose the value that is wrong.";
  return null;
}

/** The status line for a pair: "Kept both", "Consolidate: keep Meridian Growth (ELA)". */
export function decisionLabel(pair: FlaggedPair, d: Decision | undefined): string {
  if (!d) return "Needs a decision";
  if (d.outcome === "keep_both") return "Kept both";
  if (d.outcome === "fix_inventory") return "Inventory to fix";
  if (d.outcome === "revisit") return "Decide later";
  const keep = d.keepId === pair.b.id ? pair.b : pair.a;
  return `Consolidate: keep ${keep.name}`;
}
