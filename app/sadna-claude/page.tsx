"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const C = {
  cream: "#FBF6EC",
  card: "#FFFFFF",
  navy: "#1B2559",
  peri: "#4952AD",
  gold: "#C9962B",
  goldSoft: "#F3E3BC",
  text: "#2B2F45",
  muted: "#6B6F85",
};

const OPTIONS = ["מכתבים ומיילים מסודרים", "טבלאות ותקציב לבית", "דף נחיתה או אתר לעסק", "סיכום מסמכים ארוכים", "משהו אחר"];

const examples = [
  "מכתב מסודר לבנק, לעירייה או לביטוח הלאומי",
  "טבלת תקציב לבית, שמסתדרת לבד",
  "סיכום של מסמך ארוך, בשלוש שורות",
  "דף נחיתה או אתר שלם לעסק שלך",
];

export default function SadnaClaudePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [wants, setWants] = useState<string[]>([]);
  const [other, setOther] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");

  const ready = !!name && !!email && consent;
  const toggle = (o: string) => setWants((w) => (w.includes(o) ? w.filter((x) => x !== o) : [...w, o]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/sadna-claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, wants, other }),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
    setLoading(false);
  };

  const input: React.CSSProperties = {
    padding: "15px 20px",
    borderRadius: 14,
    border: `2px solid ${C.goldSoft}`,
    fontSize: "1.05rem",
    outline: "none",
    textAlign: "right",
    color: C.text,
    width: "100%",
    boxSizing: "border-box",
    background: "#FFFDF8",
  };

  return (
    <main dir="rtl" style={{ minHeight: "100vh", background: C.cream, color: C.text, padding: "36px 16px 60px" }}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}>
          <Link href="/" aria-label="מצב צבירה - לדף הבית">
            <Image src="/icon.svg" alt="מצב צבירה" width={58} height={58} style={{ borderRadius: 12 }} priority />
          </Link>
        </div>

        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <span style={{ display: "inline-block", background: C.goldSoft, color: C.navy, borderRadius: 50, padding: "7px 20px", fontSize: "0.9rem", fontWeight: 700 }}>
            ✨ רשימת המתנה
          </span>
        </div>

        <h1 style={{ textAlign: "center", color: C.navy, fontSize: "clamp(1.75rem, 6vw, 2.5rem)", fontWeight: 800, lineHeight: 1.25, margin: "0 0 12px" }}>
          סדנת קלוד:
          <br />
          <span style={{ color: C.peri }}>העובדת הנוספת שלך</span>
        </h1>
        <p style={{ textAlign: "center", fontSize: "1.12rem", lineHeight: 1.65, color: C.text, margin: "0 auto 26px", maxWidth: 470 }}>
          כל רעיון שישב לך שנים בראש ונשאר שם,
          <br />
          רק כי &quot;אין לי מושג איך עושים את זה&quot;,
          <br />
          <b style={{ color: C.peri }}>פתאום מקבל ידיים.</b>
        </p>

        <div style={{ background: C.card, borderRadius: 22, padding: "24px 22px", boxShadow: "0 10px 30px rgba(27,37,89,0.08)", marginBottom: 22 }}>
          <p style={{ color: C.navy, fontWeight: 800, fontSize: "1.1rem", margin: "0 0 14px" }}>מה למשל? בדקות:</p>
          {examples.map((b, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: i < examples.length - 1 ? 12 : 0 }}>
              <span style={{ flexShrink: 0, width: 26, height: 26, borderRadius: "50%", background: C.goldSoft, color: C.navy, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>
                {i + 1}
              </span>
              <span style={{ fontSize: "1.02rem", lineHeight: 1.55 }}>{b}</span>
            </div>
          ))}
          <p style={{ fontSize: "0.98rem", color: C.muted, lineHeight: 1.6, margin: "16px 0 0" }}>
            הסדנה עוד לא נפתחה. אם יהיה מספיק ביקוש, אבנה משהו מסודר ומעשי, ואת תהיי הראשונה לשמוע.
          </p>
        </div>

        <div id="signup" style={{ background: C.navy, borderRadius: 22, padding: "26px 22px", color: "#fff" }}>
          {status === "done" ? (
            <div style={{ textAlign: "center", padding: "10px 0" }}>
              <p style={{ fontSize: "1.6rem", margin: "0 0 8px" }}>🎉</p>
              <p style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 10px" }}>רשמתי אותך!</p>
              <p style={{ fontSize: "1rem", lineHeight: 1.6, opacity: 0.85, margin: 0 }}>
                ברגע שהסדנה תיפתח, את הראשונה לשמוע.
                <br />
                ותודה ששיתפת מה את רוצה ללמוד, ככה אני בונה אותה.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ fontSize: "1.2rem", fontWeight: 800, margin: "0 0 4px", textAlign: "center" }}>עדכני אותי כשזה נפתח</p>

              <p style={{ fontSize: "1rem", fontWeight: 700, margin: "6px 0 2px" }}>מה הכי היית רוצה שקלוד יעשה בשבילך?</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {OPTIONS.map((o) => {
                  const on = wants.includes(o);
                  return (
                    <button
                      type="button"
                      key={o}
                      onClick={() => toggle(o)}
                      aria-pressed={on}
                      style={{ background: on ? C.gold : "rgba(255,255,255,0.1)", color: "#fff", border: `1.5px solid ${on ? C.gold : "rgba(255,255,255,0.35)"}`, borderRadius: 50, padding: "8px 14px", fontSize: "0.95rem", cursor: "pointer" }}
                    >
                      {on ? "✓ " : ""}{o}
                    </button>
                  );
                })}
              </div>
              {wants.includes("משהו אחר") && (
                <input type="text" placeholder="מה למשל?" value={other} onChange={(e) => setOther(e.target.value)} dir="rtl" style={input} aria-label="מה עוד היית רוצה" />
              )}

              <input type="text" placeholder="השם שלך" value={name} onChange={(e) => setName(e.target.value)} required dir="rtl" autoComplete="given-name" style={{ ...input, marginTop: 6 }} aria-label="השם שלך" />
              <input type="email" placeholder="כתובת המייל שלך" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" autoComplete="email" style={{ ...input, textAlign: "right" }} aria-label="כתובת המייל שלך" />
              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", fontSize: "0.88rem", lineHeight: 1.5, opacity: 0.85 }}>
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0, accentColor: C.gold }} />
                <span>אני מאשרת לקבל מרבקי - מצב צבירה עדכונים על הסדנה, וגם טיפים ותכנים במייל. אפשר להסיר בכל עת.</span>
              </label>
              {status === "error" && (
                <p style={{ background: "rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 12px", fontSize: "0.92rem", margin: 0 }}>
                  אופס, משהו לא עבד. נסי שוב, או כתבי לי ל-office@matzavtzvira.com ואוסיף אותך.
                </p>
              )}
              <button
                type="submit"
                disabled={!ready || loading}
                style={{ marginTop: 4, background: ready ? C.gold : "#8C7A52", color: "#fff", border: "none", borderRadius: 14, padding: "16px 24px", fontSize: "1.1rem", fontWeight: 800, cursor: ready ? "pointer" : "not-allowed", width: "100%" }}
              >
                {loading ? "שולחת..." : "רשמי אותי ←"}
              </button>
            </form>
          )}
        </div>

        <div style={{ textAlign: "center", marginTop: 28, padding: "0 6px" }}>
          <p style={{ fontSize: "1rem", lineHeight: 1.7, color: C.text, margin: "0 0 6px" }}>
            אני רבקי, מתכננת פיננסית ממצב צבירה.
            <br />
            אני עובדת עם קלוד כל יום, וזה שינה לי את החיים.
          </p>
        </div>
      </div>
    </main>
  );
}
