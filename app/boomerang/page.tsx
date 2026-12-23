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

const taxBullets = [
  "בדיקה של דקה: מסמנות מה קרה לך, ומגלות אם שווה לך לבדוק",
  "הסימולטור החינמי של רשות המסים, ומה מכינות לפני שמתחילות",
  "הטעות שבגללה לא מעט נשואות מגישות חצי בקשה",
];

const harBullets = [
  "איך מוצאות, בחינם ובכמה דקות, קרנות וקופות ששכחת שיש לך",
  "שלב אחרי שלב, עם צילומי מסך מהאתר הרשמי",
  "מה שואלות את החברה בטלפון, ומה לא כדאי לעשות עם הכסף שמצאת",
];

const bullets = [
  "איך בודקות, בכמה דקות, איפה יושב הכסף של כל ילד",
  "בנק, מסלול זהיר או מסלול מנייתי - מה ההבדל, בשפה של תנור ומקרר",
  "כל מסלולי ההלכה בחיסכון לכל ילד, ובאיזה מדד כל אחד מושקע",
  "מה עושים אם הכסף בבנק, ואיך עוברים",
];

function OvenFridge() {
  return (
    <svg viewBox="0 0 260 150" width="100%" style={{ maxWidth: 300, display: "block", margin: "0 auto" }} aria-hidden="true">
      {/* מקרר */}
      <rect x="22" y="14" width="78" height="120" rx="12" fill="#E6EEFB" stroke={C.peri} strokeWidth="3" />
      <line x1="22" y1="58" x2="100" y2="58" stroke={C.peri} strokeWidth="3" />
      <rect x="86" y="28" width="5" height="18" rx="2.5" fill={C.peri} />
      <rect x="86" y="70" width="5" height="26" rx="2.5" fill={C.peri} />
      <text x="56" y="44" textAnchor="middle" fontSize="16">❄️</text>
      <text x="61" y="148" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.peri}>מקרר</text>
      {/* תנור */}
      <rect x="150" y="30" width="92" height="104" rx="12" fill="#FFF3DC" stroke={C.gold} strokeWidth="3" />
      <circle cx="170" cy="44" r="5" fill={C.gold} />
      <circle cx="188" cy="44" r="5" fill={C.gold} />
      <circle cx="206" cy="44" r="5" fill={C.gold} />
      <rect x="162" y="58" width="68" height="62" rx="8" fill="#FFE2A8" stroke={C.gold} strokeWidth="2.5" />
      <text x="196" y="97" textAnchor="middle" fontSize="22">🔥</text>
      <text x="196" y="148" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.gold}>תנור</text>
      {/* חץ / שאלה */}
      <text x="125" y="84" textAnchor="middle" fontSize="26" fontWeight="900" fill={C.navy}>?</text>
    </svg>
  );
}

export default function BoomerangPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");

  const ready = !!name && !!email && consent;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/boomerang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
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
        {/* לוגו */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}>
          <Link href="/" aria-label="מצב צבירה - לדף הבית">
            <Image src="/icon.svg" alt="מצב צבירה" width={58} height={58} style={{ borderRadius: 12 }} priority />
          </Link>
        </div>

        {/* תג */}
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <span style={{ display: "inline-block", background: C.goldSoft, color: C.navy, borderRadius: 50, padding: "7px 20px", fontSize: "0.9rem", fontWeight: 700 }}>
            💛 במיוחד לקהילת בומרנג
          </span>
        </div>

        {/* כותרת */}
        <h1 style={{ textAlign: "center", color: C.navy, fontSize: "clamp(1.75rem, 6vw, 2.5rem)", fontWeight: 800, lineHeight: 1.25, margin: "0 0 12px" }}>
          שלושה מדריכים במתנה:
          <br />
          <span style={{ color: C.peri }}>הכסף שמגיע לך, הכסף ששכחת, והכסף של הילדים</span>
        </h1>
        <p style={{ textAlign: "center", fontSize: "1.1rem", lineHeight: 1.65, color: C.text, margin: "0 auto 26px", maxWidth: 460 }}>
          נרשמות פעם אחת, ומקבלות את שלושתם ישר למייל.
        </p>

        {/* מדריך החזר מס */}
        <div style={{ background: C.card, borderRadius: 22, padding: "24px 22px", boxShadow: "0 10px 30px rgba(27,37,89,0.08)", marginBottom: 22, border: `2px solid ${C.goldSoft}` }}>
          <p style={{ color: C.navy, fontWeight: 800, fontSize: "1.15rem", margin: "0 0 6px" }}>🧾 מדריך 1: החזר מס</p>
          <p style={{ fontSize: "1rem", lineHeight: 1.6, color: C.muted, margin: "0 0 14px" }}>
            מילוי מקום, שני בתי ספר, חופשת לידה. לפעמים נגבה יותר מדי מס, והכסף לא חוזר לבד.
            <br />
            <b style={{ color: C.navy }}>את 2020 אפשר לבקש רק עד 31.12.2026.</b>
          </p>
          {taxBullets.map((b, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: i < taxBullets.length - 1 ? 12 : 0 }}>
              <span style={{ flexShrink: 0, width: 26, height: 26, borderRadius: "50%", background: C.goldSoft, color: C.navy, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>
                {i + 1}
              </span>
              <span style={{ fontSize: "1.02rem", lineHeight: 1.55 }}>{b}</span>
            </div>
          ))}
        </div>

        {/* מדריך 2 - הר הכסף */}
        <div style={{ background: C.card, borderRadius: 22, padding: "24px 22px", boxShadow: "0 10px 30px rgba(27,37,89,0.08)", marginBottom: 22 }}>
          <p style={{ color: C.navy, fontWeight: 800, fontSize: "1.15rem", margin: "0 0 6px" }}>⛰️ מדריך 2: הר הכסף</p>
          <p style={{ fontSize: "1rem", lineHeight: 1.6, color: C.muted, margin: "0 0 14px" }}>
            פנסיה ממקום עבודה קודם, קופה ממילוי מקום, פוליסה שנשכחה. אולי גם אצלך מחכה כסף.
          </p>
          {harBullets.map((b, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: i < harBullets.length - 1 ? 12 : 0 }}>
              <span style={{ flexShrink: 0, width: 26, height: 26, borderRadius: "50%", background: C.goldSoft, color: C.navy, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>
                {i + 1}
              </span>
              <span style={{ fontSize: "1.02rem", lineHeight: 1.55 }}>{b}</span>
            </div>
          ))}
        </div>

        <p style={{ color: C.navy, fontWeight: 800, fontSize: "1.15rem", margin: "0 0 12px", textAlign: "center" }}>🍼 מדריך 3: החיסכון לכל ילד - תנור או מקרר?</p>

        {/* איור */}
        <div style={{ background: C.card, borderRadius: 22, padding: "22px 16px 14px", boxShadow: "0 10px 30px rgba(27,37,89,0.08)", marginBottom: 22 }}>
          <OvenFridge />
          <p style={{ textAlign: "center", fontSize: "0.98rem", color: C.muted, lineHeight: 1.6, margin: "12px 0 0" }}>
            <b style={{ color: C.peri }}>מקרר</b> = הכסף שמור, אבל כמעט לא גדל.
            <br />
            <b style={{ color: C.gold }}>תנור</b> = יכול לצמוח יותר לאורך השנים, וגם לעלות ולרדת בדרך.
          </p>
        </div>

        {/* מה במדריך */}
        <div style={{ background: C.card, borderRadius: 22, padding: "24px 22px", boxShadow: "0 10px 30px rgba(27,37,89,0.08)", marginBottom: 26 }}>
          <p style={{ color: C.navy, fontWeight: 800, fontSize: "1.1rem", margin: "0 0 14px" }}>מה תמצאי במדריך לחיסכון לכל ילד:</p>
          {bullets.map((b, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: i < bullets.length - 1 ? 12 : 0 }}>
              <span style={{ flexShrink: 0, width: 26, height: 26, borderRadius: "50%", background: C.goldSoft, color: C.navy, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>
                {i + 1}
              </span>
              <span style={{ fontSize: "1.02rem", lineHeight: 1.55 }}>{b}</span>
            </div>
          ))}
        </div>

        {/* טופס */}
        <div id="signup" style={{ background: C.navy, borderRadius: 22, padding: "26px 22px", color: "#fff" }}>
          {status === "done" ? (
            <div style={{ textAlign: "center", padding: "10px 0" }}>
              <p style={{ fontSize: "1.6rem", margin: "0 0 8px" }}>🎉</p>
              <p style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 10px" }}>המדריכים בדרך אלייך!</p>
              <p style={{ fontSize: "1rem", lineHeight: 1.6, opacity: 0.85, margin: "0 0 18px" }}>
                הצצי בתיבת המייל בדקות הקרובות. לא הגיע? בדקי גם בקידומי מכירות או בספאם,
                <br />
                או כתבי לי: <a href="mailto:office@matzavtzvira.com" style={{ color: C.goldSoft }}>office@matzavtzvira.com</a>
              </p>
              <p style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 10px" }}>לא רוצה לחכות? הנה הם:</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  { href: "/articles/hechzer-mas", label: "🧾 מדריך החזר מס" },
                  { href: "/articles/har-hakessef", label: "⛰️ מדריך הר הכסף" },
                  { href: "/articles/savings-for-kids", label: "🍼 מדריך החיסכון לכל ילד" },
                ].map((g) => (
                  <Link key={g.href} href={g.href} style={{ display: "block", background: C.gold, color: "#fff", borderRadius: 14, padding: "13px 18px", fontWeight: 800, textDecoration: "none" }}>
                    {g.label} ←
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ fontSize: "1.2rem", fontWeight: 800, margin: "0 0 4px", textAlign: "center" }}>שלחי לי את שלושת המדריכים</p>
              <p style={{ fontSize: "0.95rem", opacity: 0.8, margin: "0 0 6px", textAlign: "center" }}>בחינם, ישר למייל</p>
              <input type="text" placeholder="השם שלך" value={name} onChange={(e) => setName(e.target.value)} required dir="rtl" autoComplete="given-name" style={input} aria-label="השם שלך" />
              <input type="email" placeholder="כתובת המייל שלך" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" autoComplete="email" style={{ ...input, textAlign: "right" }} aria-label="כתובת המייל שלך" />
              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", fontSize: "0.88rem", lineHeight: 1.5, opacity: 0.85 }}>
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0, accentColor: C.gold }} />
                <span>אני מאשרת לקבל מרבקי - מצב צבירה את המדריכים, וגם טיפים ותכנים במייל. אפשר להסיר בכל עת.</span>
              </label>
              {status === "error" && (
                <p style={{ background: "rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 12px", fontSize: "0.92rem", margin: 0 }}>
                  אופס, משהו לא עבד. נסי שוב, או כתבי לי ל-office@matzavtzvira.com ואשלח לך את המדריכים.
                </p>
              )}
              <button
                type="submit"
                disabled={!ready || loading}
                style={{ marginTop: 4, background: ready ? C.gold : "#8C7A52", color: "#fff", border: "none", borderRadius: 14, padding: "16px 24px", fontSize: "1.1rem", fontWeight: 800, cursor: ready ? "pointer" : "not-allowed", width: "100%" }}
              >
                {loading ? "שולחת..." : "שלחי לי את המדריכים ←"}
              </button>
            </form>
          )}
        </div>

        {/* מי אני */}
        <div style={{ textAlign: "center", marginTop: 28, padding: "0 6px" }}>
          <p style={{ fontSize: "1rem", lineHeight: 1.7, color: C.text, margin: "0 0 6px" }}>
            אני רבקי, מתכננת פיננסית ממצב צבירה,
            <br />
            וכל שבוע אני כותבת לכן בבומרנג את &quot;הכסף עושה השתדלות&quot;.
          </p>
          <p style={{ fontSize: "1rem", fontWeight: 700, color: C.peri, margin: 0 }}>
            את כבר משתדלת מספיק. הגיע הזמן שגם הכסף של הילדים ישתדל בשבילם.
          </p>
        </div>

        <p style={{ textAlign: "center", fontSize: "0.78rem", color: C.muted, lineHeight: 1.6, marginTop: 30 }}>
          כל האמור הוא למטרת העשרה והדרכה בלבד, ואינו מהווה ייעוץ פיננסי, המלצה להשקעה או תחליף לייעוץ מקצועי. כל פעולה בשוק ההון הינה על אחריותך בלבד.
        </p>
      </div>
    </main>
  );
}
