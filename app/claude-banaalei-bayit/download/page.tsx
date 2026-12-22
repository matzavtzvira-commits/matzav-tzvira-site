import type { Metadata } from "next";
import { verifyCbbToken } from "@/lib/cbb/delivery";
import { box, btn, card, h1, muted, p, wrap } from "./ui";

export const metadata: Metadata = {
  title: "ההורדה שלך | קלוד בנעלי בית",
  robots: { index: false, follow: false },
};

const SUPPORT = "matzavtzvira@gmail.com";
const CLAUDE_PLANS = "https://claude.com/pricing";
// Set when the install video is recorded (file on the site, not YouTube).
const INSTALL_VIDEO = "";

const step: React.CSSProperties = { display: "flex", gap: 14, alignItems: "flex-start", textAlign: "right", margin: "0 0 22px" };
const num: React.CSSProperties = {
  flex: "0 0 34px", height: 34, borderRadius: 17, display: "grid", placeItems: "center", fontWeight: 800,
  background: "linear-gradient(135deg,#d97757,#5b86ff)",
};
const stepText: React.CSSProperties = { fontSize: 17, lineHeight: 1.7, color: "rgba(255,255,255,.9)" };

const STEPS: Array<[string, string]> = [
  ["מורידים", "לוחצים על הכפתור למעלה. הקובץ נשמר בתיקיית ״הורדות״."],
  ["מחלצים", "לחיצה ימנית על הקובץ ← ״חלץ הכל״ ← ״חלץ״."],
  ["לוחצים פעמיים", "בתיקייה שנפתחה, על הקובץ ״התקנה-בלחיצה״."],
  ["חלון כחול של Windows?", "זה תקין, כי הקובץ חדש. לוחצים ״מידע נוסף״ (More info) ואז ״הפעל בכל זאת״ (Run anyway)."],
  ["״לאפשר שינויים?״", "לוחצים ״כן״."],
  ["ממלאים שם ועיסוק", "ולוחצים ״התחילי התקנה״. עכשיו אפשר להכין קפה, זה לוקח כמה דקות."],
  ["מזל טוב!", "בסוף מופיע מסך עם הצעדים הבאים: פותחים את ״קלוד בנעלי בית״ בשולחן העבודה ומתחברים לחשבון קלוד."],
];

export default async function DownloadPage({ searchParams }: { searchParams: Promise<{ t?: string; e?: string }> }) {
  const { t, e } = await searchParams;
  const v = verifyCbbToken(t);

  if (!v.ok) {
    const expired = (e || v.reason) === "expired";
    return (
      <main style={wrap}>
        <div style={card}>
          <h1 style={h1}>{expired ? "הקישור פג תוקף" : "הקישור לא תקין"}</h1>
          <p style={p}>{expired ? "קישור ההורדה תקף ל-90 יום." : "כדאי להעתיק את הקישור מהמייל במלואו."}</p>
          <p style={p}>כתבי לי ואשלח לך קישור חדש:<br /><a href={`mailto:${SUPPORT}`} style={{ color: "#f0a27f" }}>{SUPPORT}</a></p>
        </div>
      </main>
    );
  }

  const href = `/api/cbb-download?t=${encodeURIComponent(t!)}`;
  return (
    <main style={wrap}>
      <div style={card}>
        <h1 style={h1}>הנה העובד החדש שלך</h1>
        <p style={p}>קובץ אחד, ואחריו כמה אישורים פשוטים.</p>
        <p style={muted}>הדף הזה אישי, רק בשבילך, ולא להעברה.<br />הוא פעיל 90 יום מיום הקנייה, אז כדאי<br />להוריד את הקובץ עכשיו ולשמור אותו.</p>
        <div style={{ margin: "8px 0 34px" }}>
          <a href={href} style={btn}>להורדת הקובץ</a>
        </div>
        {INSTALL_VIDEO ? (
          <video src={INSTALL_VIDEO} controls playsInline style={{ width: "100%", borderRadius: 18, margin: "0 0 30px" }} />
        ) : null}
        <div style={box}>
          <h2 style={{ fontSize: 22, margin: "0 0 22px" }}>ההתקנה, צעד אחרי צעד</h2>
          {STEPS.map(([title, text], i) => (
            <div key={i} style={step}>
              <span style={num}>{i + 1}</span>
              <span style={stepText}><b>{title}</b><br />{text}</span>
            </div>
          ))}
        </div>
        <div style={{ ...box, margin: "0 0 26px" }}>
          <p style={{ ...p, margin: "0 0 16px" }}>כדי לעבוד איתו צריך מנוי לקלוד.<br />המסלול הבסיסי עולה 20 דולר לחודש<br />(לפני מס, אם חל).</p>
          <a href={CLAUDE_PLANS} target="_blank" rel="noopener noreferrer" style={{ ...btn, fontSize: 17, padding: "13px 30px" }}>לפתיחת מנוי לקלוד</a>
          <p style={{ ...muted, margin: "14px 0 0" }}>בעמוד שנפתח בוחרים במסלול Pro.<br />כבר יש לך מנוי? אפשר לדלג.</p>
        </div>
        <p style={muted}>יש סינון באינטרנט? אם משהו חסום,<br />ההתקנה תגיד לך בדיוק מה לבקש לפתוח.</p>
        <p style={muted}>נתקעת? כתבי לי:<br /><a href={`mailto:${SUPPORT}`} style={{ color: "#f0a27f" }}>{SUPPORT}</a></p>
        <p style={{ ...muted, fontSize: 13, marginTop: 30 }}>המוצר מיועד לשימוש אישי של הקונה בלבד.<br />אין להעביר, למכור או לשתף את הקובץ או את הקישור.</p>
      </div>
    </main>
  );
}
