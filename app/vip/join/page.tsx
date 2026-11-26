"use client";
import { useState } from "react";
import { usePostHog } from "posthog-js/react";

// ─── Settings (update here) ──────────────────────────────────────────────────
// Cardcom payment page for ליווי VIP at 1,490 (up to 5 installments).
// Product name on Cardcom must contain "ליווי" (the daily sync relies on it).
const CARDCOM_URL = "https://secure.cardcom.solutions/EA/EA5/WzfQFUyIIEWrawhrZu8o6Q/PaymentSP";
// Google Calendar appointment schedule for the 10-minute question call.
// TODO: replace with the booking link once it is created.
const BOOKING_URL = "https://calendar.app.google/HBX4SXRJLecwyDAq6";
// Up to 20 ליוויים a month. When the month is full, set to false:
// the pay button turns into a link to the waitlist.
const SPOTS_OPEN = true;

const PRICE = "1,490";
const INSTALLMENTS = 5;
const INSTALLMENT_AMOUNT = "298";

// ─── Colors ───────────────────────────────────────────────────────────────────
const navy  = "#060D3C";
const blue  = "#124AF0";
const green = "#21F0B0";
const gold  = "#E7C66B";
const white = "#FFFFFF";
const soft  = "rgba(255,255,255,0.8)";
const dim   = "rgba(255,255,255,0.62)";

const why = [
  {
    icon: "🤝",
    title: "כוח של קבוצה",
    text: "כקבוצה גדולה של נשים, אנחנו מקבלות דמי ניהול מעולים. לבד, מול הסוכן, לא תמיד תקבלי אותם.",
  },
  {
    icon: "🔭",
    title: "כל התמונה, לא רק חלק ממנה",
    text: "הסוכן רואה בדרך כלל רק את המוצרים שהוא מנהל. אנחנו מסתכלות על הכל ביחד: פנסיה, קרן השתלמות, גמל, חיסכון לכל ילד, משכנתא והחסכונות בבנק.",
  },
  {
    icon: "📑",
    title: "הביורוקרטיה עלינו",
    text: "טפסים, ניודים, טלפונים לחברות. זה לא את, זו הביורוקרטיה. אנחנו עושות את זה בשבילך, ואת רק מאשרת.",
  },
  {
    icon: "✅",
    title: "כל צעד עובר אישור",
    text: "אני לא בעלת רישיון. לכן כל שינוי בתיק עובר בדיקה ואישור של סוכנת בעלת רישיון שעובדת איתנו, ורק אז מבצעים אותו.",
  },
];

const included = [
  { title: "תמונה מלאה של הכסף שלך", text: "מיפוי של כל האפיקים במקום אחד: איפה כל שקל יושב, כמה הוא עולה לך, ואם הוא במקום הנכון." },
  { title: "דמי ניהול מעולים", text: "בודקות כמה את משלמת היום, ופועלות להוריד לתנאים שאנחנו משיגות כקבוצה." },
  { title: "סדר לחתונות הילדים", text: "כמה צריך לכל ילד, כמה זמן נשאר עד החתונה, ותוכנית פעולה מדויקת שמתאימה לך ולמשפחה." },
  { title: "פיזור נכון", text: "לכל מטרה פיזור משלה: הפנסיה בנפרד, הכסף לחתונות ולשמחות בנפרד. לא כל הכסף באפיק אחד." },
  { title: "מסלולים כשרים", text: "חשוב לך שהכסף יהיה כשר? מעבירות אותו למסלולים כשרים, בכל מקום שיש." },
  { title: "חיסכון לכל ילד", text: "בודקות באיזה מסלול יושב הכסף של כל ילד, ואם כדאי להעביר אותו למסלול אחר." },
  { title: "כספים אבודים", text: "מאתרות כספים ישנים שנשכחו בקופות ובחברות הביטוח, ומחזירות אותם לעבוד בשבילך." },
  { title: "בדיקת משכנתא", text: "בדיקה אצל יועצת משכנתאות מומחית שעובדת איתנו, אם יש מה לחסוך. הבדיקה והטיפול ישירות מולך, בתשלום נפרד." },
  { title: "דשבורד אישי", text: "לראות גם בעוד שנה איפה הכסף שלך, כמה יש, ולמה הוא שם. אין לך גישה לאינטרנט? מקבלת הכל בקובץ PDF מסודר." },
  { title: "התוכנית הדיגיטלית ״שוק ההון - בנעלי בית״", text: "גישה מלאה, כדי להבין איך שוק ההון עובד, בשפה פשוטה ובלי פחד." },
];

const steps = [
  { n: "1", title: "מצטרפת", text: "תשלום מאובטח, אפשר עד 5 תשלומים." },
  { n: "2", title: "ממלאת שאלון", text: "מגיע אלייך למייל תוך יום. בערך 10 דקות." },
  { n: "3", title: "אנחנו עובדות", text: "אוספות את כל המידע, בודקות ובונות לך תוכנית." },
  { n: "4", title: "שיחת תוכנית", text: "עוברות יחד על הכל. את מאשרת, אנחנו מבצעות." },
];

const faq = [
  {
    q: "כמה זמן לוקח הליווי?",
    a: "כמה שבועות, תלוי בתיק. רוב העבודה עלינו: את ממלאת שאלון אחד, מאשרת את התוכנית בשיחה, ואנחנו מבצעות.",
  },
  {
    q: "בעלי צריך להיות שותף?",
    a: "כדאי מאוד. זה הכסף של שניכם, ושיחת התוכנית מתאימה לשניכם יחד.",
  },
  {
    q: "יש לי מעט כסף. זה בשבילי?",
    a: "הליווי מתחיל ממה שכבר יש לך: פנסיה, קרן השתלמות, חיסכון לכל ילד. גם תיק קטן שווה סדר.",
  },
  {
    q: "אפשר לשלם בתשלומים?",
    a: `כן, עד ${INSTALLMENTS} תשלומים של ${INSTALLMENT_AMOUNT} ש״ח.`,
  },
  {
    q: "אני עוד לא בטוחה. אפשר לשאול קודם?",
    a: "ברור. אפשר לקבוע שיחה קצרה של 10 דקות, בלי שום התחייבות.",
  },
];

export default function VipJoinPage() {
  const posthog = usePostHog();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const track = (event: string) => {
    try { posthog?.capture(event); } catch { /* silent */ }
  };

  const card: React.CSSProperties = {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 20,
    padding: "22px 22px",
    textAlign: "right",
  };

  const section: React.CSSProperties = { marginTop: 56 };
  const h2: React.CSSProperties = {
    color: white, fontSize: "clamp(1.35rem, 4.4vw, 1.75rem)", fontWeight: 800,
    lineHeight: 1.4, margin: "0 0 22px", textAlign: "center",
  };

  const payHref = SPOTS_OPEN ? (CARDCOM_URL || "#") : "/vip/waitlist";

  const PayButton = ({ label }: { label: string }) => (
    <a
      href={payHref}
      onClick={() => track(SPOTS_OPEN ? "vip_join_pay_click" : "vip_join_waitlist_click")}
      className="vj-btn"
      style={{ position: "relative", display: "inline-block", textDecoration: "none" }}
    >
      <span style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "url('/btn-green.svg?v=2')", backgroundRepeat: "no-repeat", backgroundSize: "110% 560%", backgroundPosition: "center 43%" }} />
      <span style={{ position: "relative", zIndex: 1, color: navy, padding: "17px 44px", fontWeight: 800, fontSize: "1.08rem", display: "block" }}>
        {SPOTS_OPEN ? label : "החודש התמלא. להרשמה לחודש הבא"}
      </span>
    </a>
  );

  const AskLink = ({ text }: { text: string }) => (
    <a
      href={BOOKING_URL || "#"}
      target={BOOKING_URL ? "_blank" : undefined}
      rel="noopener noreferrer"
      onClick={() => track("vip_join_booking_click")}
      style={{ color: green, fontWeight: 700, fontSize: "0.98rem", textDecoration: "underline", textUnderlineOffset: 5 }}
    >
      {text}
    </a>
  );

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(ellipse at 50% 0%, #1535B5 0%, #060D3C 60%)",
        padding: "48px 1rem 64px",
        direction: "rtl",
      }}
    >
      <style>{`
        @keyframes vjRise { 0% { opacity:0; transform: translateY(18px); } 100% { opacity:1; transform: translateY(0); } }
        .vj-rise { opacity:0; animation: vjRise 0.6s ease forwards; }
        .vj-d1 { animation-delay: 0.1s; } .vj-d2 { animation-delay: 0.22s; } .vj-d3 { animation-delay: 0.34s; } .vj-d4 { animation-delay: 0.46s; }
        .vj-btn { transition: transform 0.2s; }
        .vj-btn:hover { transform: translateY(-3px); }
        .vj-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .vj-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
        @media (max-width: 640px) {
          .vj-grid { grid-template-columns: 1fr; }
          .vj-steps { grid-template-columns: 1fr 1fr; }
        }
        @media (prefers-reduced-motion: reduce) { .vj-rise { animation: none; opacity: 1; } }
      `}</style>

      <div style={{ maxWidth: 760, width: "100%", margin: "0 auto", textAlign: "center" }}>

        {/* לוגו */}
        <div className="vj-rise" style={{ width: 112, height: 112, margin: "0 auto 30px", borderRadius: 28, overflow: "hidden", background: white, boxShadow: "0 10px 30px rgba(0,0,0,0.35), 0 0 0 1px rgba(231,198,107,0.45)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/vip-logo-tile.png" alt="מצב צבירה - ליווי VIP" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
        </div>

        {/* ─── פתיחה ─────────────────────────────────────────────────── */}
        <p className="vj-rise vj-d1" style={{ color: gold, fontWeight: 800, fontSize: "1rem", margin: "0 0 10px", letterSpacing: 0.5 }}>
          ליווי VIP | מצב צבירה
        </p>
        <h1 className="vj-rise vj-d2" style={{ color: white, fontSize: "clamp(1.7rem, 5.6vw, 2.5rem)", fontWeight: 800, lineHeight: 1.35, margin: "0 0 18px" }}>
          את כבר משתדלת מספיק.
          <br />
          <span style={{ color: green }}>הגיע הזמן שגם הכסף שלך ישתדל בשבילך.</span>
        </h1>
        <p className="vj-rise vj-d3" style={{ color: soft, fontSize: "1.05rem", lineHeight: 1.85, margin: "0 auto 14px", maxWidth: 560 }}>
          אנחנו נכנסות לנעליים שלך, עושות סדר בכל הכסף של המשפחה,
          ובונות לך תוכנית פעולה מדויקת.
          <br />
          <strong style={{ color: white }}>את מאשרת. אנחנו מבצעות.</strong>
        </p>
        <p className="vj-rise vj-d3" style={{ color: dim, fontSize: "0.98rem", lineHeight: 1.8, margin: "0 auto 28px" }}>
          רק את יודעת כמה פעמים אמרת &quot;אני צריכה לבדוק את זה&quot;.
          <br />
          הפעם, אנחנו בודקות בשבילך.
        </p>
        <div className="vj-rise vj-d4">
          <a href="#join" className="vj-btn" style={{ position: "relative", display: "inline-block", textDecoration: "none" }}>
            <span style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "url('/btn-green.svg?v=2')", backgroundRepeat: "no-repeat", backgroundSize: "110% 560%", backgroundPosition: "center 43%" }} />
            <span style={{ position: "relative", zIndex: 1, color: navy, padding: "17px 44px", fontWeight: 800, fontSize: "1.08rem", display: "block" }}>
              אני רוצה להתחיל
            </span>
          </a>
        </div>

        {/* ─── למה ליווי ולא לבד ─────────────────────────────────────── */}
        <section style={section}>
          <h2 style={h2}>למה ליווי, ולא לבד?</h2>
          <div className="vj-grid">
            {why.map(w => (
              <div key={w.title} style={card}>
                <div style={{ fontSize: "1.6rem", marginBottom: 8 }}>{w.icon}</div>
                <p style={{ color: white, fontWeight: 800, fontSize: "1.08rem", margin: "0 0 8px" }}>{w.title}</p>
                <p style={{ color: soft, fontSize: "0.96rem", lineHeight: 1.75, margin: 0 }}>{w.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── מה מקבלים ─────────────────────────────────────────────── */}
        <section style={section}>
          <h2 style={h2}>מה מקבלים בליווי</h2>
          <div style={{ ...card, padding: "10px 22px" }}>
            {included.map((item, i) => (
              <div key={item.title} style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "16px 0", borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.1)" }}>
                <span style={{ flexShrink: 0, width: 28, height: 28, borderRadius: "50%", background: "rgba(33,240,176,0.15)", color: green, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.95rem", marginTop: 2 }}>✓</span>
                <div>
                  <p style={{ color: white, fontWeight: 800, fontSize: "1.03rem", margin: "0 0 4px" }}>{item.title}</p>
                  <p style={{ color: soft, fontSize: "0.95rem", lineHeight: 1.7, margin: 0 }}>{item.text}</p>
                </div>
              </div>
            ))}
          </div>
          <p style={{ color: white, fontWeight: 700, fontSize: "1.08rem", lineHeight: 1.8, margin: "26px 0 0" }}>
            ובסוף, הדבר הכי חשוב:
            <br />
            <span style={{ color: gold }}>רוגע ושלווה. עשינו את ההשתדלות שלנו, והשאר בידי שמים.</span>
          </p>
        </section>

        {/* ─── איך זה עובד ───────────────────────────────────────────── */}
        <section style={section}>
          <h2 style={h2}>איך זה עובד</h2>
          <div className="vj-steps">
            {steps.map(s => (
              <div key={s.n} style={{ ...card, textAlign: "center", padding: "20px 14px" }}>
                <div style={{ width: 38, height: 38, margin: "0 auto 10px", borderRadius: "50%", background: blue, color: white, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{s.n}</div>
                <p style={{ color: white, fontWeight: 800, fontSize: "1rem", margin: "0 0 6px" }}>{s.title}</p>
                <p style={{ color: soft, fontSize: "0.9rem", lineHeight: 1.6, margin: 0 }}>{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── המחיר ─────────────────────────────────────────────────── */}
        <section id="join" style={{ ...section, scrollMarginTop: 24 }}>
          <div style={{ background: `linear-gradient(160deg, ${blue} 0%, #0a38c4 100%)`, borderRadius: 26, padding: "40px 28px", boxShadow: "0 20px 60px rgba(18,74,240,0.3)" }}>
            <p style={{ color: gold, fontWeight: 800, fontSize: "1rem", margin: "0 0 10px" }}>ההשקעה בליווי</p>
            <p style={{ color: white, fontWeight: 900, fontSize: "clamp(2.2rem, 8vw, 3rem)", margin: "0 0 4px", lineHeight: 1.1 }}>
              {PRICE} ש״ח
            </p>
            <p style={{ color: soft, fontSize: "1rem", margin: "0 0 26px" }}>
              או {INSTALLMENTS} תשלומים של {INSTALLMENT_AMOUNT} ש״ח
            </p>

            <PayButton label="אני רוצה להתחיל" />


            <p style={{ color: soft, fontSize: "0.93rem", lineHeight: 1.8, margin: "24px auto 0", maxWidth: 480 }}>
              אני לא יכולה ללוות את כולן. כדי שכל אישה תקבל אותנו באמת,
              אנחנו פותחות עד 20 ליוויים בחודש.
            </p>
          </div>
        </section>

        {/* ─── שאלה לפני (מוצג רק כשיש קישור ליומן) ──────────────────── */}
        {BOOKING_URL && (
        <section style={{ ...section, marginTop: 40 }}>
          <div style={card}>
            <p style={{ color: white, fontWeight: 800, fontSize: "1.08rem", margin: "0 0 8px", textAlign: "center" }}>
              יש לך שאלה לפני שאת מצטרפת?
            </p>
            <p style={{ color: soft, fontSize: "0.95rem", lineHeight: 1.75, margin: "0 0 14px", textAlign: "center" }}>
              אפשר לקבוע שיחה קצרה של 10 דקות, בלי שום התחייבות.
              <br />
              שני, שלישי ורביעי בבוקר (9:00-13:00)
              <br />
              שני ורביעי בערב (21:00-23:00)
            </p>
            <p style={{ textAlign: "center", margin: 0 }}>
              <AskLink text="לקביעת שיחה קצרה" />
            </p>
          </div>
        </section>
        )}

        {/* ─── שאלות ─────────────────────────────────────────────────── */}
        <section style={section}>
          <h2 style={h2}>שאלות שעולות</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {faq.filter(f => BOOKING_URL || !f.q.startsWith("אני עוד לא בטוחה")).map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={f.q} style={{ ...card, padding: 0 }}>
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    style={{ width: "100%", background: "transparent", border: "none", color: white, fontFamily: "inherit", fontWeight: 700, fontSize: "1rem", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, cursor: "pointer", textAlign: "right" }}
                  >
                    <span>{f.q}</span>
                    <span style={{ color: green, fontSize: "1.3rem", lineHeight: 1, flexShrink: 0 }}>{open ? "−" : "+"}</span>
                  </button>
                  {open && (
                    <p style={{ color: soft, fontSize: "0.95rem", lineHeight: 1.75, margin: 0, padding: "0 20px 18px" }}>{f.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ─── סגירה ─────────────────────────────────────────────────── */}
        <section style={{ ...section, marginTop: 52 }}>
          <p style={{ color: white, fontWeight: 800, fontSize: "clamp(1.25rem, 4.2vw, 1.55rem)", lineHeight: 1.5, margin: "0 0 22px" }}>
            את כבר משתדלת מספיק.
            <br />
            <span style={{ color: green }}>תני לכסף שלך להשתדל בשבילך.</span>
          </p>
          <PayButton label="אני רוצה להתחיל" />
          <p style={{ color: dim, fontSize: "0.95rem", marginTop: 22 }}>רבקי</p>
        </section>

        {/* אחריות משפטית */}
        <p style={{ color: "rgba(255,255,255,0.38)", fontSize: "0.76rem", lineHeight: 1.7, marginTop: 36, marginBottom: 0 }}>
          תוצאות משתנות מאישה לאישה.
          <br />
          כל האמור הוא למטרת העשרה והדרכה בלבד, ואינו מהווה ייעוץ פיננסי, המלצה להשקעה או תחליף לייעוץ מקצועי.
          <br />
          כל פעולה בשוק ההון הינה על אחריותך בלבד.
        </p>
      </div>
    </main>
  );
}
