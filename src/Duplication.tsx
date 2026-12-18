/**
 * Coherence flags › Duplication: pairs of assessments that look like they do the same job, and the
 * district's decision on each. A mockup for UC2 on an invented district
 * (sampleData.ts).
 *
 * Detailed reports describe the inventory; this tab is a worklist. Each flagged pair is
 * opened, compared and closed with a decision (PairDialog), by pair or by assessment.
 */
import { useMemo, useState } from "react";
import { DISTRICT, INVENTORY, SIGNED_IN, clearDecision, resetDecisions, saveDecision, useDecisions } from "./sampleData";
import SubjectChip from "./SubjectChip";
import PairDialog from "./PairDialog";
import {
  KIND_LABEL,
  REQUIRED_BY_LABEL,
  bothStateRequired,
  gradeOverlap,
  gradeOverlapLabel,
  STUDENT_LABEL,
  SUBJECT_SHORT,
  TYPE_LABEL,
  USE_LABEL,
  decisionLabel,
  flagPairs,
  gradeRange,
  isOpen,
  labels,
  partner,
  summarize,
  type Decision,
  type DupAssessment,
  type FlagKind,
  type FlaggedPair,
} from "./lib/flags";

type View = "pairs" | "assessments";
type KindFilter = "all" | FlagKind;
type StatusFilter = "all" | "open" | "decided";

/** Open flags, for the count on the shell's tab. */
export function useOpenFlagCount(districtId: string): number {
  const decisions = useDecisions(districtId);
  return useMemo(() => flagPairs(INVENTORY).filter((p) => isOpen(decisions.get(p.id))).length, [decisions]);
}

export default function Duplication() {
  const ctx = { canEdit: true };
  const districtId = DISTRICT.id;
  const decisions = useDecisions(districtId);
  const inventory = INVENTORY;
  const pairs = useMemo(() => flagPairs(inventory), [inventory]);
  const summary = useMemo(() => summarize(inventory, pairs), [inventory, pairs]);

  const [view, setView] = useState<View>("pairs");
  const [kind, setKind] = useState<KindFilter>("all");
  const [subject, setSubject] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [hideState, setHideState] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const subjects = useMemo(() => [...new Set(pairs.map((p) => p.a.subject))], [pairs]);
  const shown = pairs.filter(
    (p) =>
      (kind === "all" || p.kind === kind) &&
      (subject === "all" || p.a.subject === subject) &&
      !(hideState && bothStateRequired(p)) &&
      (status === "all" || (status === "open") === isOpen(decisions.get(p.id))),
  );
  const stateOnly = pairs.filter(bothStateRequired).length;
  const closed = pairs.filter((p) => !isOpen(decisions.get(p.id))).length;

  // The dialog steps through the list as filtered; a pair opened from the assessment
  // view may sit outside the filter, so it steps through every pair instead.
  const steps = shown.some((p) => p.id === openId) ? shown : pairs;
  const openIndex = steps.findIndex((p) => p.id === openId);
  const open = openIndex >= 0 ? steps[openIndex] : null;
  const who = SIGNED_IN.name;

  const onSave = (d: Decision, thenNext: boolean) => {
    if (!open) return;
    saveDecision(districtId, open.id, d);
    const next = thenNext ? steps.slice(openIndex + 1).find((p) => isOpen(decisions.get(p.id))) : undefined;
    setOpenId(next?.id ?? null);
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
        <p style={{ margin: 0, color: "var(--color-n700)", maxWidth: "70ch", flex: "1 1 360px" }}>
          Pairs of assessments in {DISTRICT.name} that look like they do the same job. A flag is a question, not a finding: open a pair, compare the two, answer the follow-up questions, and record what the district decides.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { resetDecisions(districtId); setOpenId(null); }} title="Clear the decisions made in this browser and put the two sample ones back">Reset sample decisions</button>
        <div className="seg" role="group" aria-label="View">
          <button type="button" className={view === "pairs" ? "on" : ""} aria-pressed={view === "pairs"} onClick={() => setView("pairs")}>By pair</button>
          <button type="button" className={view === "assessments" ? "on" : ""} aria-pressed={view === "assessments"} onClick={() => setView("assessments")}>By assessment</button>
        </div>
      </div>

      {/* The headline: how much was flagged, and how far the district has got. */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, marginBottom: 16 }}>
        <Stat label="Assessments flagged" value={`${summary.flagged} of ${summary.assessments}`} sub={`${Math.round((summary.flagged / summary.assessments) * 100)}% of the inventory is in at least one pair`} />
        <Stat label="Likely duplicates" value={String(summary.likely)} sub="Pairs that match on all five criteria" swatch="var(--color-flag)" />
        <Stat label="Possible overlaps" value={String(summary.overlap)} sub="Pairs that match on all but the type" swatch="var(--color-conf)" />
        <div className="card" style={{ padding: "14px 16px" }}>
          <div className="kicker">Decided</div>
          <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.2 }}>{closed} of {summary.pairs}</div>
          <div role="img" aria-label={`${closed} of ${summary.pairs} pairs decided`} style={{ height: 8, borderRadius: 999, background: "var(--color-n300)", margin: "8px 0 6px", overflow: "hidden" }}>
            <div style={{ width: `${(closed / summary.pairs) * 100}%`, height: "100%", background: "var(--color-a700)" }} />
          </div>
          <div style={{ fontSize: 13, color: "var(--color-n700)" }}>{summary.pairs - closed} still open</div>
        </div>
      </div>

      <details className="card" style={{ padding: "12px 16px", marginBottom: 16 }}>
        <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 14.5 }}>How a pair gets flagged</summary>
        <div style={{ fontSize: 14.5, color: "var(--color-n800)", marginTop: 8, maxWidth: "80ch" }}>
          <p style={{ margin: "0 0 8px" }}>
            Every assessment is compared with every other one in the district ({summary.comparisons} comparisons here). A pair is a <strong>likely duplicate</strong> when the two cover at least one of the same grades, test the same subject, are required of the same group of students, share at least one use, and are the same type of assessment. When everything matches except the type, the pair is a <strong>possible overlap</strong>.
          </p>
          <p style={{ margin: 0 }}>
            One assessment can be in several pairs, so there are more pairs than flagged assessments. The rule reads only what the inventory records, so a pair can be flagged because a value is wrong; the decision has an option for that.
          </p>
          <p style={{ margin: "8px 0 0" }}>
            These rules are a first version and are being revised. Two things are shown so a flag can be weighed: how many of the two assessments' grades are shared, and whether both are required by the state (the district cannot retire either).
          </p>
        </div>
      </details>

      {view === "pairs" ? (
        <>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
            <div className="seg" role="group" aria-label="Flag">
              {([["all", `All pairs`, summary.pairs], ["likely_duplicate", "Likely duplicates", summary.likely], ["possible_overlap", "Possible overlaps", summary.overlap]] as [KindFilter, string, number][]).map(([key, label, count]) => (
                <button key={key} type="button" className={kind === key ? "on" : ""} aria-pressed={kind === key} onClick={() => setKind(key)}>{label} ({count})</button>
              ))}
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
              Subject
              <select className="cla-input" style={{ width: "auto", minHeight: 34, fontSize: 14 }} value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option value="all">All subjects</option>
                {subjects.map((s) => <option key={s} value={s}>{SUBJECT_SHORT[s]}</option>)}
              </select>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
              Status
              <select className="cla-input" style={{ width: "auto", minHeight: 34, fontSize: 14 }} value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
                <option value="all">Open and decided</option>
                <option value="open">Open</option>
                <option value="decided">Decided</option>
              </select>
            </label>
            {stateOnly > 0 && (
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>
                <input type="checkbox" checked={hideState} onChange={(e) => setHideState(e.target.checked)} style={{ width: 16, height: 16, accentColor: "var(--color-a700)" }} />
                Hide pairs where both are state-required ({stateOnly})
              </label>
            )}
            <span style={{ marginLeft: "auto", fontSize: 13.5, color: "var(--color-n700)" }} role="status">{shown.length} {shown.length === 1 ? "pair" : "pairs"} shown</span>
          </div>
          <div className="card" style={{ padding: "6px 8px", overflowX: "auto" }}>
            <table className="table" style={{ minWidth: 860 }}>
              <caption className="sr-only">Flagged pairs of assessments</caption>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "27%" }}>Pair</th>
                  <th scope="col">Flag</th>
                  <th scope="col">Shared grades</th>
                  <th scope="col">Shared students</th>
                  <th scope="col">Shared uses</th>
                  <th scope="col">Type</th>
                  <th scope="col">Decision</th>
                  <th scope="col"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const d = decisions.get(p.id);
                  return (
                    <tr key={p.id}>
                      <th scope="row">
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <Name a={p.a} />
                          <Name a={p.b} />
                        </div>
                        <div style={{ marginTop: 5 }}><SubjectChip code={p.a.subject} label={SUBJECT_SHORT[p.a.subject]} /></div>
                      </th>
                      <td>
                        <KindPill kind={p.kind} />
                        {bothStateRequired(p) && <div style={{ marginTop: 5 }}><span className="pill pill-dash" title="The district cannot retire a state requirement">Both state-required</span></div>}
                      </td>
                      <td>
                        {gradeRange(p.sharedGrades)}
                        <div style={{ fontSize: 12.5, color: "var(--color-n700)", whiteSpace: "nowrap" }}>{gradeOverlapLabel(p)}{gradeOverlap(p).shared === 1 && " · light overlap"}</div>
                      </td>
                      <td>{labels(p.sharedStudents, STUDENT_LABEL).join(", ")}</td>
                      <td style={{ maxWidth: 200 }}>{labels(p.sharedUses, USE_LABEL).join(", ")}</td>
                      <td>{p.kind === "likely_duplicate" ? labels(p.sharedTypes, TYPE_LABEL).join(", ") : `${labels(p.a.types, TYPE_LABEL).join(", ")} vs. ${labels(p.b.types, TYPE_LABEL).join(", ").toLowerCase()}`}</td>
                      <td style={{ maxWidth: 190 }}><Status pair={p} decision={d} /></td>
                      <td style={{ textAlign: "right" }}>
                        <button type="button" className={`btn btn-sm ${isOpen(d) && ctx.canEdit ? "btn-primary" : "btn-secondary"}`} onClick={() => setOpenId(p.id)} aria-label={`${ctx.canEdit ? (d ? "Change the decision for" : "Review") : "Open"} ${p.a.name} and ${p.b.name}`}>
                          {!ctx.canEdit ? "Open" : d ? "Change" : "Review"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {shown.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: 24, textAlign: "center", color: "var(--color-n700)" }}>No pairs match these filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <ByAssessment inventory={inventory} pairs={pairs} decisions={decisions} onOpen={setOpenId} />
      )}

      {open && (
        <PairDialog
          key={open.id}
          pair={open}
          decision={decisions.get(open.id)}
          position={{ index: openIndex, total: steps.length }}
          canEdit={ctx.canEdit}
          who={who}
          onSave={onSave}
          onReopen={() => { clearDecision(districtId, open.id); setOpenId(null); }}
          onStep={(by) => setOpenId(steps[openIndex + by]?.id ?? open.id)}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}

function Stat({ label, value, sub, swatch }: { label: string; value: string; sub: string; swatch?: string }) {
  return (
    <div className="card" style={{ padding: "14px 16px" }}>
      <div className="kicker" style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {swatch && <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: "50%", background: swatch }} />}
        {label}
      </div>
      <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.2 }}>{value}</div>
      <div style={{ fontSize: 13, color: "var(--color-n700)", marginTop: 4 }}>{sub}</div>
    </div>
  );
}

function KindPill({ kind }: { kind: FlagKind }) {
  return <span className={`pill ${kind === "likely_duplicate" ? "pill-flag" : "pill-conf"}`}>{KIND_LABEL[kind]}</span>;
}

/** An assessment's name with who requires it, as the memo's (S) / (D) but in words. */
function Name({ a }: { a: DupAssessment }) {
  return (
    <span style={{ fontWeight: 700 }}>
      {a.name} <span style={{ fontWeight: 400, fontSize: 13, color: "var(--color-n700)", whiteSpace: "nowrap" }}>· {REQUIRED_BY_LABEL[a.requiredBy]}</span>
    </span>
  );
}

const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function Status({ pair, decision }: { pair: FlaggedPair; decision: Decision | undefined }) {
  if (!decision) return <span className="pill pill-dash">Needs a decision</span>;
  const parked = decision.outcome === "revisit";
  return (
    <div>
      <div style={{ fontWeight: 700, fontSize: 13.5 }}>
        <span aria-hidden="true" style={{ color: parked ? "var(--color-n600)" : "var(--color-a800)" }}>{parked ? "◷ " : "✓ "}</span>
        {decisionLabel(pair, decision)}
      </div>
      <div style={{ fontSize: 12.5, color: "var(--color-n700)" }}>{decision.by} · {shortDate(decision.at)}</div>
    </div>
  );
}

/** One row per assessment with the pairs it is in: the memo's "final flagged table". */
function ByAssessment({ inventory, pairs, decisions, onOpen }: { inventory: DupAssessment[]; pairs: FlaggedPair[]; decisions: ReadonlyMap<string, Decision>; onOpen: (pairId: string) => void }) {
  const rows = inventory
    .map((a) => ({ a, mine: pairs.filter((p) => p.a.id === a.id || p.b.id === a.id) }))
    .sort((x, y) => Number(y.mine.length > 0) - Number(x.mine.length > 0));
  const chips = (a: DupAssessment, list: FlaggedPair[]) =>
    list.length === 0 ? (
      <span style={{ color: "var(--color-n600)" }}>—</span>
    ) : (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {list.map((p) => {
          const other = partner(p, a.id);
          const done = !isOpen(decisions.get(p.id));
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onOpen(p.id)}
              title={done ? decisionLabel(p, decisions.get(p.id)) : "Needs a decision"}
              aria-label={`${KIND_LABEL[p.kind]} with ${other.name}: ${done ? decisionLabel(p, decisions.get(p.id)) : "needs a decision"}. Open the pair.`}
              style={{
                font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer", borderRadius: 999, padding: "2px 10px",
                color: "var(--color-n900)",
                background: done ? "transparent" : p.kind === "likely_duplicate" ? "var(--color-flag-wash)" : "var(--color-conf-wash)",
                border: done ? "1px dashed var(--color-n400)" : `1px solid color-mix(in srgb, ${p.kind === "likely_duplicate" ? "var(--color-flag)" : "var(--color-conf)"} 60%, transparent)`,
              }}
            >
              {done && <span aria-hidden="true">✓ </span>}
              {other.name}
            </button>
          );
        })}
      </div>
    );
  return (
    <>
      <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--color-n700)" }}>
        Every assessment in the inventory, flagged ones first. A name under a flag opens that pair; a dashed name has a decision on record.
      </p>
      <div className="card" style={{ padding: "6px 8px", overflowX: "auto" }}>
        <table className="table" style={{ minWidth: 860 }}>
          <caption className="sr-only">Assessments and the pairs each is flagged in</caption>
          <thead>
            <tr>
              <th scope="col">Assessment</th>
              <th scope="col">Required by</th>
              <th scope="col">Grades</th>
              <th scope="col">Type</th>
              <th scope="col">Likely duplicate of</th>
              <th scope="col">Possible overlap with</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ a, mine }) => (
              <tr key={a.id}>
                <th scope="row">
                  <span style={{ fontWeight: 700 }}>{a.name}</span>
                  <div style={{ marginTop: 4 }}><SubjectChip code={a.subject} label={SUBJECT_SHORT[a.subject]} /></div>
                </th>
                <td>{REQUIRED_BY_LABEL[a.requiredBy]}</td>
                <td>{gradeRange(a.grades)}</td>
                <td>{labels(a.types, TYPE_LABEL).join(", ")}</td>
                <td>{chips(a, mine.filter((p) => p.kind === "likely_duplicate"))}</td>
                <td>{chips(a, mine.filter((p) => p.kind === "possible_overlap"))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
