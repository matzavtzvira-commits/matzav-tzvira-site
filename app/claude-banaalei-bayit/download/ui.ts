import type { CSSProperties } from "react";

// Shared inline styles for the thank-you and download pages (dark, like the product page).
export const wrap: CSSProperties = {
  minHeight: "100vh", direction: "rtl", textAlign: "center", padding: "56px 1.25rem 72px",
  background: "radial-gradient(ellipse at 50% 20%, #17203a 0%, #070a12 70%)", color: "#fff",
};
export const card: CSSProperties = { maxWidth: 560, margin: "0 auto" };
export const h1: CSSProperties = { fontSize: "clamp(30px, 6vw, 42px)", fontWeight: 800, margin: "0 0 14px", lineHeight: 1.2 };
export const p: CSSProperties = { fontSize: 18, lineHeight: 1.7, margin: "0 0 22px", color: "rgba(255,255,255,.9)" };
export const muted: CSSProperties = { fontSize: 15, lineHeight: 1.7, margin: "0 0 16px", color: "rgba(255,255,255,.65)" };
export const box: CSSProperties = {
  background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 20,
  padding: "22px 20px", margin: "10px 0 30px",
};
export const btn: CSSProperties = {
  display: "inline-block", background: "linear-gradient(90deg,#d97757,#a88cf0 60%,#5b86ff)", color: "#fff",
  textDecoration: "none", fontWeight: 800, fontSize: 19, padding: "16px 38px", borderRadius: 50,
  boxShadow: "0 10px 34px rgba(91,134,255,.35)",
};
