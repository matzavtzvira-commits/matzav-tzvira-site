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
  ["לוחצים פעמיים", "בחלון שנפתח יש תיקייה אחת, ״קלוד בנעלי בית״. לחיצה כפולה עליה, ואז לחיצה כפולה על ״התקנה-בלחיצה״."],
  ["חלון כחול של Windows?", "זה תקין, כי הקובץ חדש. לוחצים ״מידע נוסף״ (More info) ואז ״הפעל בכל זאת״ (Run anyway). הופיע במקומו חלון ״אזהרת אבטחה״? לוחצים ״הפעל״ (Run). אין כפתור כזה? לחיצה ימנית על קובץ ה-ZIP ← ״מאפיינים״ ← מסמנים ״בטל חסימה״ ← ״אישור״, ומחלצים מחדש."],
  ["״לאפשר שינויים?״", "כתוב שם Windows PowerShell, וזה תקין. לוחצים ״כן״. מבקש סיסמה? צריך את הסיסמה של מי שמנהל את המחשב."],
  ["ממלאים שם ועיסוק", "ולוחצים ״התחילי התקנה״. עכשיו אפשר להכין קפה, זה לוקח 5-15 דקות. לא לסגור את החלון."],
  ["מזל טוב!", "לוחצים על הכפתור הגדול ״פתחי את קלוד בנעלי בית״. קופצת שאלה באנגלית, ולוחצים על הכפתור הכחול: Yes, I trust the authors. אחר כך נפתח דף ״התחילי כאן״, עם ההמשך צעד אחרי צעד."],
];

const FILTER_SITES = [
  "claude.ai, claude.com, anthropic.com, downloads.claude.ai",
  "cdn.winget.microsoft.com",
  "github.com, githubusercontent.com",
  "nodejs.org, python.org, pypi.org, files.pythonhosted.org",
  "code.visualstudio.com, vscode.download.prss.microsoft.com",
  "marketplace.visualstudio.com, gallerycdn.vsassets.io",
  "registry.npmjs.org",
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
          <h2 style={{ fontSize: 22, margin: "0 0 10px" }}>ההתקנה, צעד אחרי צעד</h2>
          <p style={{ ...muted, margin: "0 0 22px" }}>רוצה את זה על נייר, עם תמונה של כל מסך?<br /><a href="/claude-banaalei-bayit/install-guide.pdf" target="_blank" rel="noopener noreferrer" style={{ color: "#f0a27f", fontWeight: 700 }}>מדריך התקנה להדפסה (PDF)</a></p>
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
        <div style={{ ...box, margin: "0 0 26px" }}>
          <p style={{ ...p, margin: "0 0 12px" }}>יש סינון באינטרנט?</p>
          <p style={{ ...muted, margin: "0 0 12px" }}>כדאי לשלוח לספק הסינון את הרשימה הזאת<br />עוד לפני ההתקנה, ולבקש לפתוח:</p>
          <div dir="ltr" style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(255,255,255,.85)", textAlign: "left", background: "rgba(0,0,0,.25)", borderRadius: 12, padding: "12px 16px", userSelect: "all" }}>
            {FILTER_SITES.map((l) => <div key={l}>{l}</div>)}
          </div>
          <p style={{ ...muted, margin: "12px 0 8px" }}>ולעבודה עם הכלים (גופנים, תמונות, אווטאר, קול):</p>
          <div dir="ltr" style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(255,255,255,.85)", textAlign: "left", background: "rgba(0,0,0,.25)", borderRadius: 12, padding: "12px 16px", userSelect: "all" }}>
            <div>fonts.googleapis.com, fonts.gstatic.com</div>
            <div>pixabay.com, pexels.com, pin.it, i.pinimg.com</div>
            <div>api.heygen.com, api.elevenlabs.io, generativelanguage.googleapis.com</div>
          </div>
          <p style={{ ...muted, margin: "12px 0 0" }}>ואם בכל זאת משהו ייחסם,<br />ההתקנה תכתוב בדיוק מה לבקש.</p>
        </div>
        <p style={muted}>נתקעת? כתבי לי:<br /><a href={`mailto:${SUPPORT}`} style={{ color: "#f0a27f" }}>{SUPPORT}</a></p>
        <p style={{ ...muted, fontSize: 13, marginTop: 30 }}>המוצר מיועד לשימוש אישי של הקונה בלבד.<br />אין להעביר, למכור או לשתף את הקובץ או את הקישור.</p>
      </div>
    </main>
  );
}
