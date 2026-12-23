"use client";
import { useState } from "react";

// A short "tick what happened to you" check inside an article section.
// Nothing is saved or sent: the result is shown on the page only.
export function Checklist({ items, yes, no }: { items: string[]; yes: string; no: string }) {
  const [checked, setChecked] = useState<boolean[]>(() => items.map(() => false));
  const [shown, setShown] = useState(false);
  const count = checked.filter(Boolean).length;

  return (
    <div style={{ marginTop: 18 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((item, i) => (
          <label
            key={i}
            style={{
              display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer",
              background: checked[i] ? "#EAFBF4" : "#F4F7FF", border: `1px solid ${checked[i] ? "#21C28A" : "#E8EDFF"}`,
              borderRadius: 12, padding: "12px 14px", lineHeight: 1.6, fontSize: "0.98rem", color: "#292929",
            }}
          >
            <input
              type="checkbox"
              checked={checked[i]}
              onChange={(e) => { const next = [...checked]; next[i] = e.target.checked; setChecked(next); setShown(false); }}
              style={{ width: 20, height: 20, marginTop: 3, flexShrink: 0, accentColor: "#124AF0" }}
            />
            <span>{item}</span>
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setShown(true)}
        className="art-btn"
        style={{ marginTop: 18, background: "#124AF0", color: "white", border: "none", borderRadius: 50, padding: "12px 28px", fontWeight: 700, fontSize: "0.95rem", cursor: "pointer" }}
      >
        מה יצא לי?
      </button>
      {shown && (
        <div style={{ marginTop: 16, background: count ? "#FFF8E6" : "#F4F7FF", border: `1px solid ${count ? "#E9C46A" : "#E8EDFF"}`, borderRadius: 14, padding: "16px 18px" }}>
          {count > 0 && <p style={{ margin: "0 0 8px", fontWeight: 800, color: "#124AF0" }}>סימנת {count === 1 ? "דבר אחד" : `${count} דברים`}.</p>}
          <p style={{ margin: 0, lineHeight: 1.9, color: "#444", whiteSpace: "pre-line" }}>{count > 0 ? yes : no}</p>
        </div>
      )}
    </div>
  );
}
