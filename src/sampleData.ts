/**
 * Sample data for the mockup: a fictional district's inventory with the five fields the
 * flagging rules read. Every district, assessment, vendor, person, date and figure here
 * is made up. No row comes from a real district's inventory, and none should be added:
 * this page is public.
 *
 * Decisions are kept in the browser (localStorage), so a tester's work survives a reload;
 * "Reset sample decisions" on the page puts the two seeded ones back.
 */
import { useSyncExternalStore } from "react";
import type { Decision, DupAssessment, RequiredBy } from "./lib/flags";
import { GRADE_ORDER, pairId } from "./lib/flags";

const grades = (from: string, to: string) => GRADE_ORDER.slice(GRADE_ORDER.indexOf(from), GRADE_ORDER.indexOf(to) + 1);
const ALL = ["all_students"];

let n = 0;
const row = (
  name: string,
  subject: string,
  requiredBy: RequiredBy,
  gradeCodes: string[],
  students: string[],
  types: string[],
  uses: string[],
  windows: string,
  minutesPerYear: number | null,
  vendor: string | null = null,
  annualCostUsd: number | null = null,
): DupAssessment => ({ id: `dup-${String(++n).padStart(2, "0")}`, name, subject, requiredBy, grades: gradeCodes, students, types, uses, windows, minutesPerYear, vendor, annualCostUsd });

export const INVENTORY: DupAssessment[] = [
  row("Cascadia Measures of Progress", "ela_literacy", "state", grades("g3", "g8"), ALL, ["summative"], ["certify_learning", "accountability"], "Apr 12 – May 21", 150, "Cascadia Department of Education"),
  row("Cascadia Measures of Progress", "math", "state", grades("g3", "g8"), ALL, ["summative"], ["certify_learning", "accountability"], "Apr 12 – May 21", 150, "Cascadia Department of Education"),
  row("Cascadia Measures of Progress: Science", "science", "state", ["g5", "g8"], ALL, ["summative"], ["certify_learning", "accountability"], "May 3 – May 28", 120, "Cascadia Department of Education"),
  row("Cascadia Alternate Assessment", "ela_literacy", "state", grades("g3", "g8"), ["disabilities"], ["summative"], ["certify_learning", "accountability"], "Mar 1 – Apr 30", 90, "Cascadia Department of Education"),
  row("Cascadia Alternate Assessment", "math", "state", grades("g3", "g8"), ["disabilities"], ["summative"], ["certify_learning", "accountability"], "Mar 1 – Apr 30", 90, "Cascadia Department of Education"),
  row("Annual Language Proficiency Test", "english_language_proficiency", "state", grades("k", "g8"), ["english_learners"], ["summative"], ["progress_monitoring", "certify_learning", "accountability"], "Feb 1 – Mar 26", 180, "Cascadia Department of Education"),
  row("Alternate Language Proficiency Test", "english_language_proficiency", "state", grades("k", "g8"), ["english_learners", "disabilities"], ["summative"], ["progress_monitoring", "certify_learning", "accountability"], "Feb 1 – Mar 26", 120, "Cascadia Department of Education"),
  row("Language Proficiency Screener", "english_language_proficiency", "state", grades("k", "g8"), ["english_learners"], ["screener"], ["student_identification", "placement_readiness_entry"], "Within 30 days of enrollment", 60, "Cascadia Department of Education"),
  row("Newcomer Placement Interview", "english_language_proficiency", "district", grades("k", "g8"), ["english_learners"], ["screener"], ["student_identification", "placement_readiness_entry"], "At enrollment", 40),
  row("Meridian Growth", "ela_literacy", "district", grades("k", "g8"), ALL, ["interim"], ["placement_readiness_entry", "instructional_utility", "progress_monitoring"], "Sep 8 – 26; Jan 11 – 29; May 3 – 21", 150, "Meridian Learning", 86400),
  row("Meridian Growth", "math", "district", grades("k", "g8"), ALL, ["interim"], ["placement_readiness_entry", "instructional_utility", "progress_monitoring"], "Sep 8 – 26; Jan 11 – 29; May 3 – 21", 150, "Meridian Learning", 86400),
  row("Quarterly Interim Check", "ela_literacy", "district", grades("g3", "g8"), ALL, ["interim"], ["instructional_utility", "progress_monitoring"], "Oct, Dec, Mar, May", 180, "Northwind Assessment Co.", 41250),
  row("Quarterly Interim Check", "math", "district", grades("g3", "g8"), ALL, ["interim"], ["instructional_utility", "progress_monitoring"], "Oct, Dec, Mar, May", 180, "Northwind Assessment Co.", 41250),
  row("District Writing Benchmark", "ela_literacy", "district", grades("g3", "g8"), ALL, ["interim"], ["instructional_utility"], "Nov 2 – 13; Mar 8 – 19", 120),
  row("Bright Start Literacy Screener", "ela_literacy", "state", grades("k", "g3"), ALL, ["screener"], ["student_identification", "instructional_utility"], "Sep, Jan, May", 45, "Bright Start Education", 18900),
  row("Classroom Reading Inventory", "ela_literacy", "school", grades("k", "g2"), ALL, ["diagnostic"], ["instructional_utility", "progress_monitoring"], "Each trimester", 60),
  row("Dual Language Literacy Check", "ela_literacy", "district", grades("k", "g5"), ["dual_language"], ["interim"], ["progress_monitoring"], "Jan 19 – Feb 5", 45),
  row("Unit Assessments", "math", "teacher", grades("k", "g8"), ALL, ["formative"], ["instructional_utility"], "End of each unit", 360, "Harbor Math Studio"),
  row("Math Fact Fluency Check", "math", "school", grades("g2", "g5"), ALL, ["formative"], ["progress_monitoring"], "Monthly", 50),
  row("Science Performance Tasks", "science", "district", grades("g6", "g8"), ALL, ["formative"], ["instructional_utility"], "Once each semester", 90),
  row("Social Studies Common Assessment", "social_studies", "district", grades("g6", "g8"), ALL, ["summative"], ["certify_learning"], "Jun 1 – 11", 60),
  row("Kindergarten Readiness Inventory", "other", "state", ["k"], ALL, ["screener"], ["placement_readiness_entry"], "First 30 days of school", 30, "Cascadia Department of Education"),
  row("Advanced Learner Screener", "other", "district", ["g2", "g5"], ALL, ["screener"], ["student_identification"], "Oct 12 – 23", 90, "Pinecrest Assessment", 12600),
  row("Universal Wellbeing Survey", "other", "district", grades("g3", "g8"), ALL, ["other"], ["policy_program_planning"], "Nov, Apr", 40),
];

const byName = (name: string, subject: string) => INVENTORY.find((a) => a.name === name && a.subject === subject)!.id;

/** Two decisions already on record, so the list opens with every status on show. The
 * people are invented. */
const SEEDED: [string, Decision][] = [
  [
    pairId(byName("Annual Language Proficiency Test", "english_language_proficiency"), byName("Alternate Language Proficiency Test", "english_language_proficiency")),
    { outcome: "keep_both", reasons: ["required", "students"], keepId: null, wrongFields: [], answers: { students: "no", decisions: "yes", droppable: "no" }, note: "The alternate form is only for English learners with significant cognitive disabilities. No student takes both.", by: "Priya Raman", at: "2026-12-09" },
  ],
  [
    pairId(byName("Meridian Growth", "ela_literacy"), byName("Classroom Reading Inventory", "ela_literacy")),
    { outcome: "revisit", reasons: [], keepId: null, wrongFields: [], answers: { students: "yes", decisions: "unsure" }, note: "Only two schools still use the inventory. Ask the K–2 principals at the January meeting.", by: "Priya Raman", at: "2026-12-11" },
  ],
];

export const DISTRICT = { id: "cedar-valley", name: "Cedar Valley School District" };
/** The person the mockup is signed in as. */
export const SIGNED_IN = { name: "Jordan Ellis", role: "Editor" };

const STORAGE_KEY = "class-uc2-mockup:decisions:v2";
const load = (): Map<string, Decision> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return new Map(JSON.parse(raw) as [string, Decision][]);
  } catch {
    /* unreadable or unavailable storage: fall back to the seeded decisions */
  }
  return new Map(SEEDED);
};
const persist = (s: Map<string, Decision>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...s]));
  } catch {
    /* storage unavailable: decisions last for this visit only */
  }
};

/* One store per district, read from the browser on first use. */
const stores = new Map<string, Map<string, Decision>>();
const snapshots = new Map<string, ReadonlyMap<string, Decision>>();
const listeners = new Set<() => void>();

const storeFor = (districtId: string) => {
  let s = stores.get(districtId);
  if (!s) {
    s = load();
    stores.set(districtId, s);
    snapshots.set(districtId, new Map(s));
  }
  return s;
};

const publish = (districtId: string) => {
  persist(storeFor(districtId));
  snapshots.set(districtId, new Map(storeFor(districtId)));
  listeners.forEach((l) => l());
};

export function saveDecision(districtId: string, pair: string, decision: Decision) {
  storeFor(districtId).set(pair, decision);
  publish(districtId);
}

export function clearDecision(districtId: string, pair: string) {
  storeFor(districtId).delete(pair);
  publish(districtId);
}

/** Back to the two seeded decisions. */
export function resetDecisions(districtId: string) {
  stores.set(districtId, new Map(SEEDED));
  publish(districtId);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** The district's decisions by pair id; re-renders when one is saved or reopened. */
export function useDecisions(districtId: string): ReadonlyMap<string, Decision> {
  return useSyncExternalStore(subscribe, () => {
    storeFor(districtId);
    return snapshots.get(districtId)!;
  });
}
