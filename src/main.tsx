/**
 * The mockup's frame: the CLASS header, the section tabs, and the sub-tabs of Coherence
 * flags (Duplication, Alignment, Interventions) around the one screen being designed.
 * Everything but Duplication is shown for context and does nothing here.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Duplication, { useOpenFlagCount } from "./Duplication";
import { DISTRICT, SIGNED_IN } from "./sampleData";

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const TABS = [
  { label: "District profile", dot: "var(--color-a700)" },
  { label: "Source repository", dot: "#808adc" },
  { label: "Detailed reports", dot: "#ffb42f" },
];

function App() {
  const openFlags = useOpenFlagCount(DISTRICT.id);
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div className="rainbow" aria-hidden="true" />
      <div role="note" style={{ background: "var(--color-n900)", color: "#fff", fontSize: 13.5, padding: "7px 24px", textAlign: "center" }}>
        <strong>Design mockup with sample data.</strong> The district, its assessments and the people named here are invented. Only Coherence flags › Duplication works.
      </div>
      <div style={{ maxWidth: 1180, width: "100%", margin: "0 auto", padding: "18px 24px 0", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div style={{ marginRight: "auto", minWidth: 0 }}>
            <div className="kicker" style={{ color: "var(--color-a900)" }}>CLASS · Coherent Local Assessment</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 2, flexWrap: "wrap" }}>
              <span className="avatar" style={{ width: 34, height: 34, fontSize: 12, background: "#478dc8" }} aria-hidden="true">{initials(DISTRICT.name)}</span>
              <h1 style={{ fontWeight: 800, fontSize: 26 }}>{DISTRICT.name}</h1>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, border: "1px solid var(--color-hairline)", borderRadius: 999, padding: "4px 14px 4px 4px" }}>
            <span className="avatar" style={{ width: 30, height: 30, fontSize: 12, background: "var(--color-a200)", color: "var(--color-a900)" }} aria-hidden="true">{initials(SIGNED_IN.name)}</span>
            <span>
              <span style={{ display: "block", fontWeight: 600 }}>{SIGNED_IN.name}</span>
              <span style={{ display: "block", fontSize: 12.5, color: "var(--color-n600)" }}>{SIGNED_IN.role} · 1 district</span>
            </span>
          </div>
        </div>
        <nav aria-label="Sections" style={{ display: "flex", gap: 8, marginTop: 16, overflowX: "auto", paddingBottom: 2 }}>
          {TABS.map((t) => (
            <span key={t.label} className="tab" aria-disabled="true" title="Not part of this mockup" style={{ cursor: "default", opacity: 0.7 }}>
              <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: "50%", background: t.dot, flex: "none" }} />
              {t.label}
            </span>
          ))}
          <span className="tab on" aria-current="page">
            <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: "50%", background: "#fff", flex: "none" }} />
            Coherence flags
            {openFlags > 0 && (
              <span className="cnt" title={`${openFlags} flagged ${openFlags === 1 ? "pair needs" : "pairs need"} a decision`}>
                {openFlags}<span className="sr-only"> open</span>
              </span>
            )}
          </span>
        </nav>
      </div>
      <main id="main" style={{ maxWidth: 1180, width: "100%", margin: "0 auto", padding: "24px 24px 80px", flex: 1, boxSizing: "border-box" }}>
        <div role="tablist" aria-label="Coherence flags" style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--color-divider)", marginBottom: 20, overflowX: "auto" }}>
          <span role="tab" aria-selected="true" style={{ padding: "8px 14px", fontWeight: 700, fontSize: 15, borderBottom: "3px solid var(--color-a700)", marginBottom: -1, whiteSpace: "nowrap" }}>
            Duplication{openFlags > 0 && <span style={{ fontWeight: 600, color: "var(--color-n700)" }}> · {openFlags} open</span>}
          </span>
          {["Alignment", "Interventions"].map((label) => (
            <span key={label} role="tab" aria-selected="false" aria-disabled="true" title="Planned. Not part of this mockup." style={{ padding: "8px 14px", fontSize: 15, color: "var(--color-n600)", borderBottom: "3px solid transparent", whiteSpace: "nowrap" }}>
              {label} <span className="pill pill-dash" style={{ marginLeft: 4 }}>Planned</span>
            </span>
          ))}
        </div>
        <Duplication />
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
