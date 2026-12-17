/** The CLASS dialog frame (overlay + centred card). Escape and the overlay close it; focus moves in on open, stays
 * inside while open, and returns to the opener on close (useDialogFocus). */
import { useDialogFocus } from "./useDialogFocus";

export default function Modal({ title, kicker, hint, labelledBy, width = 560, onClose, children }: {
  title: string;
  kicker?: string;
  hint?: string;
  labelledBy: string;
  width?: number;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useDialogFocus<HTMLDivElement>(onClose);

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "color-mix(in srgb,#1d1f20 35%,transparent)", zIndex: 60 }} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="card"
        style={{ position: "fixed", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: `min(${width}px, calc(100% - 32px))`, maxHeight: "calc(100vh - 32px)", overflow: "auto", zIndex: 61, boxShadow: "0 20px 60px color-mix(in srgb,#1d1f20 25%,transparent)", padding: "22px 24px", display: "flex", flexDirection: "column", gap: 14 }}
      >
        <div>
          {kicker && <div className="kicker">{kicker}</div>}
          <h3 id={labelledBy} style={{ fontSize: 20, marginTop: kicker ? 4 : 0 }}>{title}</h3>
          {hint && <div style={{ fontSize: 13.5, color: "var(--color-n600)", marginTop: 4 }}>{hint}</div>}
        </div>
        {children}
      </div>
    </>
  );
}

/** One error line inside a dialog or card, in the flag wash. */
export function ErrorLine({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" style={{ fontSize: 13.5, background: "var(--color-flag-wash)", border: "1px solid color-mix(in srgb, var(--color-flag) 60%, transparent)", borderRadius: 8, padding: "8px 10px" }}>
      {children}
    </div>
  );
}

