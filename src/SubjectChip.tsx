/** The subject an assessment tests, as a small coloured chip: the same hue for the same
 * subject everywhere in CLASS. */
const SUBJECT_COLORS: Record<string, { bg: string; fg: string; edge: string; dot: string }> = {
  math: { bg: "#e8effd", fg: "#1f3f8f", edge: "#c5d5f5", dot: "#3b63c8" },
  ela_literacy: { bg: "#fdebdc", fg: "#8a3d00", edge: "#f5d2b4", dot: "#d9731a" },
  science: { bg: "#e4f5e8", fg: "#1f6b34", edge: "#bfe4c9", dot: "#2f9a52" },
  social_studies: { bg: "#f1e8fb", fg: "#5b2a86", edge: "#dcc8f0", dot: "#8a52c4" },
  english_language_proficiency: { bg: "#fdf4d6", fg: "#6f5200", edge: "#f1e0a2", dot: "#c99a00" },
  other: { bg: "var(--color-n200)", fg: "var(--color-n800)", edge: "var(--color-n300)", dot: "var(--color-n600)" },
};

export default function SubjectChip({ code, label }: { code: string; label: string }) {
  const c = SUBJECT_COLORS[code] ?? SUBJECT_COLORS.other;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "1px 8px", borderRadius: 999, fontSize: 12, fontWeight: 600, lineHeight: 1.5, whiteSpace: "nowrap", background: c.bg, color: c.fg, border: `1px solid ${c.edge}` }}>
      <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: c.dot, flex: "none" }} />
      {label}
    </span>
  );
}
