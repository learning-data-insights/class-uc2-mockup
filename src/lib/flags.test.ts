import { describe, expect, it } from "vitest";
import { INVENTORY } from "../sampleData";
import { comparePair, decisionLabel, flagPairs, gradeRange, isOpen, missingFromDecision, summarize, type Decision, type DupAssessment } from "./flags";

const base: DupAssessment = {
  id: "a",
  name: "A",
  subject: "math",
  grades: ["g3", "g4"],
  students: ["all_students"],
  uses: ["progress_monitoring", "instructional_utility"],
  types: ["interim"],
  requiredBy: "district",
  windows: "",
  minutesPerYear: null,
  vendor: null,
  annualCostUsd: null,
};
const other = (patch: Partial<DupAssessment>): DupAssessment => ({ ...base, id: "b", name: "B", ...patch });

describe("comparePair", () => {
  it("flags a likely duplicate when all five criteria match", () => {
    const pair = comparePair(base, other({ grades: ["g4", "g5"], uses: ["progress_monitoring"] }));
    expect(pair?.kind).toBe("likely_duplicate");
    expect(pair?.sharedGrades).toEqual(["g4"]);
    expect(pair?.sharedUses).toEqual(["progress_monitoring"]);
  });

  it("flags a possible overlap when only the type differs", () => {
    const pair = comparePair(base, other({ types: ["screener"] }));
    expect(pair?.kind).toBe("possible_overlap");
    expect(pair?.sharedTypes).toEqual([]);
  });

  it("matches on any one shared type when an assessment has several", () => {
    expect(comparePair(base, other({ types: ["diagnostic", "interim"] }))?.kind).toBe("likely_duplicate");
  });

  it.each([
    ["subject", { subject: "ela_literacy" }],
    ["grades", { grades: ["g7"] }],
    ["students", { students: ["english_learners"] }],
    ["uses", { uses: ["accountability"] }],
  ])("does not flag when %s differs", (_, patch) => {
    expect(comparePair(base, other(patch))).toBeNull();
  });

  it("never pairs an assessment with itself", () => {
    expect(comparePair(base, base)).toBeNull();
  });
});

describe("flagPairs on the sample district", () => {
  const pairs = flagPairs(INVENTORY);
  const summary = summarize(INVENTORY, pairs);

  it("lists each pair once, likely duplicates first", () => {
    expect(new Set(pairs.map((p) => p.id)).size).toBe(pairs.length);
    const firstOverlap = pairs.findIndex((p) => p.kind === "possible_overlap");
    expect(pairs.slice(firstOverlap).every((p) => p.kind === "possible_overlap")).toBe(true);
  });

  it("counts pairs and flagged assessments separately", () => {
    expect(summary.likely + summary.overlap).toBe(summary.pairs);
    expect(summary.flagged).toBeLessThanOrEqual(summary.assessments);
    expect(summary.comparisons).toBe((summary.assessments * (summary.assessments - 1)) / 2);
    // The prototype needs both kinds on show and some assessments with no flag.
    expect(summary.likely).toBeGreaterThan(0);
    expect(summary.overlap).toBeGreaterThan(0);
    expect(summary.flagged).toBeLessThan(summary.assessments);
  });
});

describe("gradeRange", () => {
  it("joins runs and keeps gaps", () => {
    expect(gradeRange(["k", "g1", "g2"])).toBe("K–2");
    expect(gradeRange(["g2", "g5"])).toBe("2, 5");
    expect(gradeRange(["g8", "k", "g1", "g2", "g5"])).toBe("K–2, 5, 8");
    expect(gradeRange(["g3", "g4"])).toBe("3, 4");
    expect(gradeRange([])).toBe("—");
  });
});

describe("decisions", () => {
  const blank = { outcome: "keep_both" as const, reasons: [], keepId: null, wrongFields: [], note: "" };
  const pair = comparePair(base, other({}))!;

  it("asks for what each outcome needs", () => {
    expect(missingFromDecision(blank)).toMatch(/reason/);
    expect(missingFromDecision({ ...blank, reasons: ["other"] })).toMatch(/note/);
    expect(missingFromDecision({ ...blank, reasons: ["students"] })).toBeNull();
    expect(missingFromDecision({ ...blank, outcome: "consolidate" })).toMatch(/stays/);
    expect(missingFromDecision({ ...blank, outcome: "fix_inventory" })).toMatch(/wrong/);
    expect(missingFromDecision({ ...blank, outcome: "revisit" })).toBeNull();
  });

  it("keeps a parked pair open", () => {
    const d: Decision = { ...blank, outcome: "revisit", by: "x", at: "2026-12-01" };
    expect(isOpen(undefined)).toBe(true);
    expect(isOpen(d)).toBe(true);
    expect(isOpen({ ...d, outcome: "consolidate", keepId: "a" })).toBe(false);
  });

  it("names the assessment that stays", () => {
    expect(decisionLabel(pair, { ...blank, outcome: "consolidate", keepId: "b", by: "x", at: "2026-12-01" })).toBe("Consolidate: keep B");
    expect(decisionLabel(pair, undefined)).toBe("Needs a decision");
  });
});
