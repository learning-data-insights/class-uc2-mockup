/**
 * The decision dialog for one flagged pair: the two
 * assessments side by side on the five criteria the rule reads, the context a person
 * needs that the rule does not read (who requires each, when, how long, what it costs),
 * a fixed set of follow-up questions, and the decision: keep both, consolidate, the inventory is wrong, or decide later.
 */
import { useId, useState } from "react";
import Modal, { ErrorLine } from "./Modal";
import {
  ANSWER_LABEL,
  CRITERIA,
  FOLLOW_UPS,
  KEEP_REASONS,
  KIND_LABEL,
  OUTCOMES,
  REQUIRED_BY_LABEL,
  STUDENT_LABEL,
  SUBJECT_SHORT,
  TYPE_LABEL,
  USE_LABEL,
  bothStateRequired,
  displayName,
  gradeOverlapLabel,
  suggestOutcome,
  gradeRange,
  labels,
  missingFromDecision,
  type Answer,
  type Answers,
  type Decision,
  type DupAssessment,
  type FlaggedPair,
  type Outcome,
} from "./lib/flags";

const usd = (v: number | null) => (v === null ? "No contract on record" : `$${v.toLocaleString("en-US")} a year`);
const minutes = (v: number | null) => (v === null ? "Not stated" : `${v} min per student a year`);
const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function PairDialog({ pair, decision, position, canEdit, who, onSave, onReopen, onStep, onClose }: {
  pair: FlaggedPair;
  decision: Decision | undefined;
  /** "3 of 15" within the filtered list. */
  position: { index: number; total: number };
  canEdit: boolean;
  who: string;
  onSave: (d: Decision, thenNext: boolean) => void;
  onReopen: () => void;
  onStep: (by: 1 | -1) => void;
  onClose: () => void;
}) {
  const id = useId();
  const { a, b } = pair;
  const [outcome, setOutcome] = useState<Outcome | null>(decision?.outcome ?? null);
  const [reasons, setReasons] = useState<string[]>(decision?.reasons ?? []);
  const [keepId, setKeepId] = useState<string | null>(decision?.keepId ?? null);
  const [wrongFields, setWrongFields] = useState<string[]>(decision?.wrongFields ?? []);
  const [answers, setAnswers] = useState<Answers>(decision?.answers ?? {});
  const [note, setNote] = useState(decision?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  // The answers pick a decision until the person picks one themselves (or one is on record).
  const [chosenByHand, setChosenByHand] = useState(decision !== undefined);
  const answer = (key: string, value: Answer) => {
    const next = { ...answers, [key]: value };
    setAnswers(next);
    if (chosenByHand) return;
    const s = suggestOutcome(pair, next);
    setOutcome(s?.outcome ?? null);
    setReasons(s?.reasons ?? []);
    setError(null);
  };

  const toggle = (list: string[], set: (v: string[]) => void, key: string) => set(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  const submit = (thenNext: boolean) => {
    if (!outcome) return setError("Choose a decision first.");
    const draft = { outcome, reasons, keepId, wrongFields, answers, note };
    const missing = missingFromDecision(draft);
    if (missing) return setError(missing);
    onSave({ ...draft, note: note.trim(), by: who, at: new Date().toISOString().slice(0, 10) }, thenNext);
  };

  const retire = keepId ? (keepId === a.id ? b : a) : null;
  const isLikely = pair.kind === "likely_duplicate";
  const stateOnly = bothStateRequired(pair);
  const suggestion = suggestOutcome(pair, answers);

  return (
    <Modal
      labelledBy={`${id}-title`}
      kicker={`${KIND_LABEL[pair.kind]} · ${SUBJECT_SHORT[a.subject]} · pair ${position.index + 1} of ${position.total}`}
      title={`${a.name} and ${b.name}`}
      hint={isLikely
        ? "Same subject, and they share grades, students, a use and a type. Do both need to stay?"
        : "Same subject, and they share grades, students and a use, but they are different types of assessment. Worth a look."}
      width={900}
      onClose={onClose}
    >
      {/* The comparison: what the rule read, then what it did not. */}
      <div style={{ overflowX: "auto", flex: "none" }}>
        <table className="table" style={{ minWidth: 640 }}>
          <caption className="sr-only">The two assessments compared on the criteria that raised the flag</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: "16%" }}>Compared on</th>
              <th scope="col" style={{ width: "28%" }}><Head a={a} /></th>
              <th scope="col" style={{ width: "28%" }}><Head a={b} /></th>
              <th scope="col">In common</th>
            </tr>
          </thead>
          <tbody>
            <Row label="Grades" left={gradeRange(a.grades)} right={gradeRange(b.grades)} shared={`${gradeRange(pair.sharedGrades)} (${gradeOverlapLabel(pair)})`} match />
            <Row label="Students" left={labels(a.students, STUDENT_LABEL).join(", ")} right={labels(b.students, STUDENT_LABEL).join(", ")} shared={labels(pair.sharedStudents, STUDENT_LABEL).join(", ")} match />
            <Row
              label="Used for"
              left={<Marked codes={a.uses} shared={pair.sharedUses} map={USE_LABEL} />}
              right={<Marked codes={b.uses} shared={pair.sharedUses} map={USE_LABEL} />}
              shared={`${pair.sharedUses.length} of ${new Set([...a.uses, ...b.uses]).size} uses`}
              match
            />
            <Row
              label="Type"
              left={labels(a.types, TYPE_LABEL).join(", ")}
              right={labels(b.types, TYPE_LABEL).join(", ")}
              shared={isLikely ? labels(pair.sharedTypes, TYPE_LABEL).join(", ") : "Different types"}
              match={isLikely}
            />
            <tr>
              <td colSpan={4} style={{ padding: "14px 10px 4px", borderBottom: 0 }}>
                <span className="kicker">Not part of the flag, but useful for deciding</span>
              </td>
            </tr>
            <Row label="Required by" left={REQUIRED_BY_LABEL[a.requiredBy]} right={REQUIRED_BY_LABEL[b.requiredBy]} />
            <Row label="Testing windows" left={a.windows} right={b.windows} />
            <Row label="Testing time" left={minutes(a.minutesPerYear)} right={minutes(b.minutesPerYear)} />
            <Row label="Vendor" left={a.vendor ?? "None (made in the district)"} right={b.vendor ?? "None (made in the district)"} />
            <Row label="Contract" left={usd(a.annualCostUsd)} right={usd(b.annualCostUsd)} />
          </tbody>
        </table>
      </div>

      {stateOnly && (
        <p role="note" style={{ margin: 0, flex: "none", fontSize: 14, background: "var(--color-n200)", borderRadius: 8, padding: "9px 12px" }}>
          <strong>Both are required by the state.</strong> The district cannot retire either one, so this pair is here for the record. “Keep both” closes it.
        </p>
      )}

      {/* The follow-up questions: the same fixed set for every pair. */}
      <fieldset className="card-inner" disabled={!canEdit} style={{ padding: "12px 16px", margin: 0, minWidth: 0, flex: "none" }}>
        <legend className="kicker" style={{ padding: "0 6px" }}>Follow-up questions</legend>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {FOLLOW_UPS.map((q) => (
            <div key={q.key} role="radiogroup" aria-label={q.question} style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 14.5 }}>
              <span style={{ flex: "1 1 320px" }}>{q.question}</span>
              <span style={{ display: "flex", gap: 14 }}>
                {(Object.keys(ANSWER_LABEL) as Answer[]).map((v) => (
                  <label key={v} style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer", whiteSpace: "nowrap" }}>
                    <input type="radio" name={`${id}-q-${q.key}`} checked={answers[q.key] === v} onChange={() => answer(q.key, v)} style={{ accentColor: "var(--color-a700)" }} />
                    {ANSWER_LABEL[v]}
                  </label>
                ))}
              </span>
            </div>
          ))}
        </div>
        {suggestion && (
          <p role="status" style={{ margin: "10px 0 0", fontSize: 13.5, color: "var(--color-n800)" }}>
            Your answers point to <strong>{OUTCOMES.find((o) => o.key === suggestion.outcome)!.label.toLowerCase()}</strong>: {suggestion.why}.{" "}
            {outcome === suggestion.outcome ? "It is selected below, and you can choose a different one." : "You have chosen a different decision below."}
          </p>
        )}
      </fieldset>

      {/* The decision. */}
      {canEdit ? (
        <fieldset className="card-inner" style={{ padding: "14px 16px", margin: 0, minWidth: 0, flex: "none" }}>
          <legend className="kicker" style={{ padding: "0 6px" }}>Your decision</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 8 }}>
            {OUTCOMES.map((o) => {
              const on = outcome === o.key;
              return (
                <label key={o.key} style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "10px 12px", borderRadius: 10, cursor: "pointer", border: `1.5px solid ${on ? "var(--color-a700)" : "var(--color-divider)"}`, background: on ? "var(--color-a100)" : "transparent" }}>
                  <input type="radio" name={`${id}-outcome`} checked={on} onChange={() => { setOutcome(o.key); setChosenByHand(true); setError(null); }} style={{ marginTop: 3, accentColor: "var(--color-a700)" }} />
                  <span>
                    <span style={{ display: "block", fontWeight: 700, fontSize: 14.5 }}>
                      {o.label}
                      {suggestion?.outcome === o.key && <span className="pill pill-ok" style={{ marginLeft: 8 }}>Suggested</span>}
                    </span>
                    <span style={{ display: "block", fontSize: 13, color: "var(--color-n700)", marginTop: 2 }}>{o.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>

          {outcome === "keep_both" && (
            <Group label="Why are both needed?">
              {KEEP_REASONS.map((r) => (
                <Check key={r.key} checked={reasons.includes(r.key)} onChange={() => { toggle(reasons, setReasons, r.key); setError(null); }}>{r.label}</Check>
              ))}
            </Group>
          )}

          {outcome === "consolidate" && (
            <Group label="Which one stays?">
              {[a, b].map((x) => {
                const other = x.id === a.id ? b : a;
                // Keeping x retires the other; a state requirement is not the district's to retire.
                const blocked = other.requiredBy === "state";
                return (
                  <label key={x.id} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 14.5, opacity: blocked ? 0.6 : 1, cursor: blocked ? "not-allowed" : "pointer" }}>
                    <input type="radio" name={`${id}-keep`} disabled={blocked} checked={keepId === x.id} onChange={() => { setKeepId(x.id); setError(null); }} style={{ marginTop: 3, accentColor: "var(--color-a700)" }} />
                    <span>
                      Keep <strong>{displayName(x)}</strong>
                      {blocked && <span style={{ display: "block", fontSize: 13, color: "var(--color-n700)" }}>Not available: {other.name} is required by the state.</span>}
                    </span>
                  </label>
                );
              })}
              {retire && (
                <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-n800)", background: "var(--color-a100)", borderRadius: 8, padding: "8px 10px" }}>
                  Retiring {retire.name} would give back{" "}
                  <strong>{retire.minutesPerYear === null ? "an unstated amount of testing time" : `about ${retire.minutesPerYear} minutes per student a year`}</strong> in grades {gradeRange(retire.grades)}
                  {retire.annualCostUsd !== null && <> and a contract of <strong>${retire.annualCostUsd.toLocaleString("en-US")} a year</strong></>}. Nothing changes in the inventory until the district acts on it.
                </p>
              )}
            </Group>
          )}

          {outcome === "fix_inventory" && (
            <Group label="Which recorded value is wrong?">
              {CRITERIA.map((c) => (
                <Check key={c.key} checked={wrongFields.includes(c.key)} onChange={() => { toggle(wrongFields, setWrongFields, c.key); setError(null); }}>{c.label}</Check>
              ))}
              <span style={{ fontSize: 13.5, color: "var(--color-n700)" }}>In CLASS, a link here opens the table view at these two assessments. It is not part of this mockup.</span>
            </Group>
          )}

          {outcome && (
            <label style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 14 }}>
              <span className="kicker">Note {outcome === "revisit" ? "(what is needed to decide)" : "(optional)"}</span>
              <textarea className="cla-input" style={{ minHeight: 64 }} value={note} onChange={(e) => { setNote(e.target.value); setError(null); }} />
            </label>
          )}
        </fieldset>
      ) : (
        <div className="card-inner" style={{ padding: "12px 16px", fontSize: 14.5 }}>
          <div className="kicker">Decision</div>
          <p style={{ margin: "4px 0 0" }}>{decision ? "A decision is on record for this pair." : "No decision yet. Editors of this district can record one."}</p>
        </div>
      )}

      {decision && (
        <div style={{ fontSize: 13.5, color: "var(--color-n700)" }}>
          On record: decided by {decision.by} on {longDate(decision.at)}.
          {decision.note && !canEdit && <> “{decision.note}”</>}
        </div>
      )}
      {error && <ErrorLine>{error}</ErrorLine>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onStep(-1)} disabled={position.index === 0}>Previous pair</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onStep(1)} disabled={position.index >= position.total - 1}>Next pair</button>
        <span style={{ flex: 1 }} />
        {canEdit && decision && <button type="button" className="btn btn-ghost btn-sm" onClick={onReopen}>Clear the decision</button>}
        <button type="button" className="btn btn-secondary" onClick={onClose}>{canEdit ? "Cancel" : "Close"}</button>
        {canEdit && <button type="button" className="btn btn-secondary" onClick={() => submit(false)}>Save</button>}
        {canEdit && <button type="button" className="btn btn-primary" onClick={() => submit(true)}>Save and next</button>}
      </div>
    </Modal>
  );
}

function Head({ a }: { a: DupAssessment }) {
  return (
    <span style={{ display: "block", textTransform: "none", letterSpacing: 0, fontSize: 14.5, color: "var(--color-ink)", whiteSpace: "normal" }}>
      {a.name}
      <span style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "var(--color-n700)" }}>{SUBJECT_SHORT[a.subject]}</span>
    </span>
  );
}

/** One comparison row. `match` true / false draws the verdict; undefined is a context row. */
function Row({ label, left, right, shared, match }: { label: string; left: React.ReactNode; right: React.ReactNode; shared?: string; match?: boolean }) {
  return (
    <tr>
      <th scope="row" style={{ fontWeight: 700, color: "var(--color-n800)" }}>{label}</th>
      <td>{left}</td>
      <td>{right}</td>
      <td>
        {match === undefined ? null : (
          <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6 }}>
            <span className={`pill ${match ? "pill-ok" : "pill-dash"}`}>{match ? "Match" : "No match"}</span>
            <span style={{ fontSize: 13.5 }}>{shared}</span>
          </span>
        )}
      </td>
    </tr>
  );
}

/** A value list with the shared values in bold, so "matched on one use of four" is visible. */
function Marked({ codes, shared, map }: { codes: string[]; shared: string[]; map: Record<string, string> }) {
  return (
    <span>
      {codes.map((c, i) => (
        <span key={c}>
          {i > 0 && ", "}
          {shared.includes(c) ? <strong>{map[c] ?? c}</strong> : <span style={{ color: "var(--color-n700)" }}>{map[c] ?? c}</span>}
        </span>
      ))}
    </span>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14 }}>
      <span className="kicker">{label}</span>
      {children}
    </div>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14.5, cursor: "pointer" }}>
      <input type="checkbox" checked={checked} onChange={onChange} style={{ width: 16, height: 16, accentColor: "var(--color-a700)" }} />
      {children}
    </label>
  );
}
