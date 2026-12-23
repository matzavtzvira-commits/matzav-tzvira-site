"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { usePostHog } from "posthog-js/react";
import s from "./page.module.css";

// ─── הגדרות (לעדכן כאן) ──────────────────────────────────────────────────────
// דף התשלום בקארדקום: קלוד בנעלי בית, 297 ש"ח
const CARDCOM_URL = "https://secure.cardcom.solutions/EA/EA5/LMNHy9IHKkOVrHNWrD5Q/PaymentSP";
const PRICE = "297";
// מבצע 24 שעות לנרשמות (רבקי 22.12.2026). אחרי המועד הדף חוזר לבד ל-297. בקארדקום מחזירים ידנית.
const EARLY_PRICE = "197";
const EARLY_UNTIL = Date.parse("2026-12-23T12:00:00+02:00");
const EARLY_LABEL = "עד רביעי, 23.12, ב-12:00 בצהריים";
const EMAIL = "matzavtzvira@gmail.com";

type Task = { t: string; ask: string; tag?: string };

const homeTasks: Task[] = [
  { t: "תפריט לבר מצווה", ask: "תכין לי תפריט לבר מצווה ל-120 איש, עם כמויות ורשימת קניות מסודרת." },
  { t: "להשוות לפני שקונים", ask: "אני מתלבטת בין שלוש מכונות כביסה. תשווה ביניהן בטבלה ותסביר לי מה באמת חשוב." },
  { t: "לוח תורנויות לילדים", ask: "תבנה לי טבלת תורנויות לילדים לכל השבוע, שאפשר להדפיס ולתלות על המקרר." },
  { t: "תוכנית אישית לדיאטה", ask: "תבנה לי תפריט לשבוע, 1,400 קלוריות, עם מה שיש בדרך כלל במטבח שלי." },
  { t: "מצגת לאסיפת הורים", ask: "תכין לי מצגת קצרה לאסיפת הורים על הטיול השנתי." },
  { t: "סדר במחשב", ask: "תמיין לי את כל התמונות מהשמחה לתיקיות לפי תאריך, ותכין מהן אלבום דיגיטלי." },
];

const bizTasks: Task[] = [
  { t: "אתר ודף נחיתה", ask: "תבנה לי דף נחיתה לעסק שלי. הנה אתר שאני אוהבת את הסגנון שלו.", tag: "סקיל מוכן" },
  { t: "מענה למיילים", ask: "תעבור על המיילים מהיום ותכין טיוטות תשובה בסגנון שלי.", tag: "מכין טיוטות, את שולחת" },
  { t: "מערכת ללידים", ask: "תבנה לי מערכת פשוטה לנהל את כל הפניות ומתי לחזור לכל אחת.", tag: "סקיל מוכן" },
  { t: "לוגו ובאנרים", ask: "תעצב לי לוגו לעסק, ואחר כך באנר לסטטוס עם המבצע של החודש.", tag: "סקיל מוכן" },
  { t: "סרטונים", ask: "תחתוך לי את השקטים מהסרטון, תוסיף כתוביות ותהפוך אותו לסטטוס.", tag: "סקיל מוכן" },
  { t: "מערכות ואוטומציות", ask: "כל חודש אני מעתיקה נתונים מאקסל למערכת. תעשה שזה יקרה לבד." },
];

const skills = [
  { n: "תפריט הבית", d: "מה אפשר לעשות כאן, ואיך מבקשים. בשביל הרגע שבו לא יודעים מאיפה להתחיל." },
  { n: "תקציב ביתי", d: "קובץ אקסל עם נוסחאות, מעשר, אירועים גדולים וחיסכון." },
  { n: "מענה למיילים", d: "לומד איך את כותבת ומכין טיוטות. את מאשרת ושולחת." },
  { n: "אתר ודף נחיתה", d: "מהשראה שאת אוהבת לדף אמיתי, לא גנרי." },
  { n: "מייל שיווקי", d: "רעיונות, כותרות ומייל מוכן לרשימת התפוצה." },
  { n: "מערכת לידים", d: "ניהול פניות ותזכורות, הכל נשמר אצלך במחשב." },
  { n: "מצגות", d: "PowerPoint בעברית, מימין לשמאל, שאפשר לערוך." },
  { n: "לוגו ומיתוג", d: "מהשראה בפינטרסט ל-3 כיווני לוגו וערכת מותג." },
  { n: "באנרים", d: "סטטוס, פוסט, באנר למייל ופלאייר להדפסה." },
  { n: "עריכת סרטונים", d: "חיתוך, הסרת שקטים, כתוביות, מוזיקה ולוגו." },
  { n: "סטודיו סרטוני שיווק", d: "תסריט, תמונות, מוזיקה שנחתכת לפי הקצב. סרטון מוכן לסטטוס." },
  { n: "הנפשת לוגו", d: "הלוגו שלך זז: פתיח לסרטון, GIF לחתימה ואנימציה לאתר." },
  { n: "אווטאר מדבר", d: "סרטון של דמות שמדברת את הטקסט שלך.", paid: "HeyGen" },
  { n: "קריינות בעברית", d: "קול טבעי לסרטון, למודעה או למענה טלפוני.", paid: "ElevenLabs" },
];

const N = skills.length;

// שלושת הכלים המובילים - עם תצוגה אמיתית ממה שהם הפיקו
const featured = [
  { n: "סטודיו סרטוני שיווק", d: "תסריט, תמונות, מוזיקה שנחתכת לפי הקצב וכתוביות. סרטון מוכן לסטטוס, בלי לצלם.", video: "/claude-banaalei-bayit/video-studio.mp4", poster: "/claude-banaalei-bayit/video-studio.jpg", note: "הסרטון הזה יצא מהכלי" },
  { n: "הנפשת לוגו", d: "9 סגנונות הנפשה: פתיח לסרטון, GIF לחתימה במייל, גרסה שקופה ואנימציה לאתר.", video: "/claude-banaalei-bayit/logo-motion.mp4", poster: "/claude-banaalei-bayit/logo-motion.jpg", note: "ההנפשה הזו יצאה מהכלי" },
  { n: "אתר ודף נחיתה", d: "מהשראה שאת אוהבת לדף אמיתי, לא גנרי. עם מעברים, אנימציות ומובייל.", img: "/claude-banaalei-bayit/site-preview.webp", note: "הדף שאת קוראת עכשיו" },
];
const featuredNames = featured.map((f) => f.n);

// חלון העבודה החי בראש הדף
const demos = [
  { ask: "תכין לי תפריט לבר מצווה ל-120 איש, עם רשימת קניות", steps: ["שאלתי 4 שאלות קצרות", "בניתי תפריט ל-120 איש", "חישבתי כמויות לכל מנה", "סידרתי רשימת קניות לפי מחלקות"], file: "תפריט-בר-מצווה.xlsx" },
  { ask: "תעצב לי באנר לסטטוס, למבצע של החודש", steps: ["לקחתי את הצבעים והלוגו שלך", "עיצבתי 3 גרסאות לבחירה", "שמרתי במידה של סטטוס"], file: "באנר-מבצע.png" },
  { ask: "תכין לי סרטון קצר להשקה, עם מוזיקה", steps: ["כתבתי תסריט לאישור שלך", "חיברתי תמונות, טקסט ומוזיקה", "חתכתי את המעברים לפי הקצב"], file: "סרטון-השקה.mp4" },
];

const marquee = ["תכין לי מצגת לאסיפת הורים", "תמיין לי את התמונות מהשמחה", "תבנה לי דף נחיתה", "תכתוב לי מייל למבצע", "תכין לי תקציב לבית", "תנפיש לי את הלוגו", "תחתוך לי את השקטים מהסרטון", "תעצב לי לוגו", "תשווה לי מחירי טיסות", "תכין לי באנר לסטטוס", "תענה לי על המיילים מהיום", "תבנה לי מערכת לניהול פניות"];

const faq = [
  { q: "נשמע טוב מדי. איפה הקאץ׳?", a: "אין קאץ׳, אבל יש אמת: הוא לא קוסם. משימה פשוטה הוא עושה מיד. משימה גדולה, כמו אתר או מערכת, לוקחת כמה בקשות ותיקונים, בדיוק כמו עם עובד אמיתי. ההבדל הוא שהוא לא נעלב. ועוד דבר אחד: למנוי של קלוד יש מכסת שימוש. אחרי יום עבודה ארוך וכבד, הוא עלול לבקש הפסקה של כמה שעות." },
  { q: "אני יכולה לעשות את כל זה לבד?", a: "כן, בהחלט. אפשר להתקין לבד, לאמן אותו ולבנות סקילים. זה פשוט לוקח זמן: לדעת מה להוריד ומה להגדיר, ולהסביר לו שוב ושוב עד שהתוצאה ברמה. לי זה לקח חצי שנה. כאן את מקבלת את זה מוכן." },
  { q: "ניסיתי כבר צ׳אט GPT, ולא יצא מזה הרבה.", a: "צ׳אט נותן לך תשובה, ואת צריכה להעתיק, להדביק ולעשות את העבודה בעצמך. כאן הוא עושה את העבודה: יוצר את הקובץ, בונה את הדף, עורך את הסרטון ושומר אצלך במחשב." },
  { q: "אין לי זמן ללמוד עוד משהו.", a: "בגלל זה אין כאן מה ללמוד. אין סדנה ואין שיעורים. מתקינים בלחיצה, ומבקשים בעברית, כמו שכותבים הודעה." },
  { q: "אני ממש לא טכנולוגית. אסתדר?", a: "בשבילך בדיוק בניתי את זה. לוחצים פעמיים על קובץ אחד, מאשרים כמה חלונות, וההתקנה עושה את השאר. אחר כך מדברים איתו בעברית, כמו שכותבים הודעה. ויש הוראות ברורות לכל צעד, עם מה כתוב על המסך ועל מה ללחוץ." },
  { q: "זה באנגלית?", a: "את כותבת לו בעברית, והוא עונה בעברית. התפריטים של התוכנה עצמה באנגלית, וההוראות אומרות בדיוק על מה ללחוץ." },
  { q: "כמה זמן לוקחת ההתקנה?", a: "אם כבר יש במחשב חלק מהתוכנות, דקות ספורות. במחשב שאין בו כלום, ההתקנה מורידה כמה תוכנות בעצמה, וזה לוקח קצת יותר. את לא צריכה לעשות כלום חוץ מלחכות." },
  { q: "יש לי מק. זה יעבוד?", a: "כרגע לא. ההתקנה בנויה למחשבי Windows 10 ו-11." },
  { q: "יש לי סינון באינטרנט.", a: "בקשי מספק הסינון לפתוח את קלוד ועוד כמה אתרים שההתקנה צריכה. אם משהו חסום, ההתקנה תגיד לך בדיוק מה לבקש." },
  { q: "צריך מנוי לקלוד?", a: "כן. כדי לעבוד איתו צריך מנוי Claude Pro, 20 דולר לחודש (לפני מס, אם חל), שמשלמים ישירות לחברה של קלוד. אפשר לבטל אותו מתי שרוצים." },
  { q: "יש לקלוד גרסה חינמית?", a: "לצ׳אט הרגיל של קלוד יש גרסה חינמית, באתר claude.ai. אבל Claude Code, זה שעושה את העבודה ושעליו בנוי קלוד בנעלי בית, עובד רק עם מנוי בתשלום." },
  { q: "אפשר להוסיף לו סקילים משלי?", a: "כן. כותבים לו ״תבנה לי סקיל ל...״, ומסבירים איך את רוצה שזה ייעשה. מאותו רגע הוא זוכר, ועושה את זה כך כל פעם." },
  { q: "הוא יכול לשלוח מיילים בשמי או למחוק לי קבצים?", a: "הוא מוגדר להכין טיוטות בלבד, ואת מחליטה מה נשלח. לפני מחיקה של קבצים הוא תמיד שואל. והמפתחות של החשבונות שלך נשארים אצלך." },
  { q: "יש ליווי אחרי הקנייה?", a: "אין ליווי צמוד. יש לך שאלה? כתבי לי במייל ואני עונה. אני כאן ולא בורחת." },
];

// כפתור: בהירו קופץ למחיר, בשאר המקומות ישר לתשלום בקארדקום
function Cta({ where, label, onTrack }: { where: string; label?: string; onTrack: (w: string) => void }) {
  return (
    <a className={s.cta} href={where === "hero" ? "#price" : CARDCOM_URL} onClick={() => onTrack(where)}>
      {label ?? "אני רוצה אותו במחשב שלי"}
      <span className={s.ctaArrow} aria-hidden>←</span>
    </a>
  );
}

function DemoWindow() {
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState(0);
  const [step, setStep] = useState(0);
  const d = demos[i];
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      t = setTimeout(() => { setTyped(d.ask.length); setStep(d.steps.length + 1); }, 0);
      return () => clearTimeout(t);
    }
    if (typed < d.ask.length) t = setTimeout(() => setTyped(typed + 1), 38);
    else if (step <= d.steps.length) t = setTimeout(() => setStep(step + 1), step === 0 ? 700 : 900);
    else t = setTimeout(() => { setI((i + 1) % demos.length); setTyped(0); setStep(0); }, 3200);
    return () => clearTimeout(t);
  }, [typed, step, i, d]);
  return (
    <div className={s.win} aria-hidden>
      <div className={s.winBar}><span className={s.winDot} /><span className={s.winDot} /><span className={s.winDot} /><b>קלוד בנעלי בית</b></div>
      <div className={s.winBody}>
        <div className={s.me}>{d.ask.slice(0, typed)}<span className={s.caret} /></div>
        {step > 0 ? (
          <div className={s.bot}>
            {d.steps.slice(0, step).map((x) => <div key={x} className={s.botStep}><i>✓</i>{x}</div>)}
            {step > d.steps.length ? <div className={s.file}><span>📄</span><bdi dir="ltr">{d.file}</bdi><small>נשמר בתיקייה ״התוצרים שלי״</small></div> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// שורות קצרות ורווחים גדולים: כל שורה בטקסט = שורה בדף
const L = (t: string) =>
  t.trim().split("\n").map((x, i, a) => (
    <Fragment key={i}>{x.trim()}{i < a.length - 1 ? <br /> : null}</Fragment>
  ));

export default function ClaudeBanaaleiBayitPage() {
  const posthog = usePostHog();
  const [tab, setTab] = useState<"home" | "biz">("home");
  const tasks = tab === "home" ? homeTasks : bizTasks;

  const track = (where: string) => posthog?.capture("claude_banaalei_bayit_cta", { where });
  const [showSticky, setShowSticky] = useState(false);
  const [early, setEarly] = useState(false);
  const price = early ? EARLY_PRICE : PRICE;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- השעה נבדקת רק בדפדפן, כדי שדף שנבנה מראש לא יציג מחיר שפג
    if (Date.now() < EARLY_UNTIL) setEarly(true);
  }, []);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setShowSticky(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const els = mainRef.current?.querySelectorAll(`.${s.reveal}`) ?? [];
    const io = new IntersectionObserver((en) => en.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add(s.in); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add(s.pre); io.observe(el); } });
    return () => { window.removeEventListener("scroll", onScroll); io.disconnect(); };
  }, []);


  return (
    <main id="main-content" className={s.page} ref={mainRef}>
      {/* ─── הירו ─── */}
      <section className={s.hero}>
        <div className={s.stage} aria-hidden>
          <div className={s.card}>
            <div className={s.sweep} />
            <div className={s.shoe}>
              <img src="/claude-banaalei-bayit/slipper.webp" alt="" />
              <div className={s.flare} />
            </div>
            <div className={s.word}><span>claude</span><b>code</b></div>
            <div className={s.sub}>בנעלי <b>בית</b></div>
          </div>
        </div>
        <div className={`${s.narrow} ${s.heroText}`}>
          <h1 className={s.h1}>
            העובד הכי חרוץ שיש.<br />
            על המחשב שלך.<br />
            <em>בלחיצה אחת.</em>
          </h1>
          <p className={s.lead}>{L(`
            Claude Code מותקן ומוכן לעבודה,
            עם ${N} כלים בעברית
            שבניתי מתוך חצי שנה
            של עבודה יומיומית שלי עם קלוד.
            בלי סדנה. בלי התקנות מסובכות.
            את רק מבקשת.`)}
          </p>
          <Cta where="hero" onTrack={track} />
          <p className={s.ctaNote}>מוצר דיגיטלי · התקנה בלחיצה · למחשבי Windows</p>
        </div>
      </section>

      {/* ─── חלון עבודה חי ─── */}
      <section className={`${s.demo} ${s.slant}`}>
        <div className={s.container}>
          <div className={s.demoGrid}>
            <div className={s.demoText}>
              <span className={s.eyebrow}>ככה זה נראה</span>
              <h2 className={s.h2}>את כותבת בעברית.<br /><em>הוא עושה את העבודה.</em></h2>
              <p className={s.p}>{L(`
                לא תשובה שצריך להעתיק.
                קובץ מוכן, שנשמר אצלך במחשב.`)}
              </p>
            </div>
            <DemoWindow />
          </div>
        </div>
        <div className={s.marquee} aria-hidden>
          <div className={s.marqueeTrack}>
            {[...marquee, ...marquee].map((x, k) => <span key={k}>״{x}״</span>)}
          </div>
        </div>
      </section>

      {/* ─── הכאב ─── */}
      <section className={`${s.section} ${s.pain} ${s.slantR}`}>
        <div className={s.narrow}>
          <h2 className={s.h2}>בואי נדבר בכנות.</h2>
          <ul className={s.questions}>
            <li>כמה פעמים כבר אמרת לעצמך ״אני חייבת להבין את ה-AI הזה״, ודחית לשבוע הבא?</li>
            <li>כמה ערבים השבוע הלכו על משימות שמישהו אחר היה יכול לעשות במקומך?</li>
            <li>ניסית פעם להתקין משהו, ונתקעת מול מסך שחור עם מילים באנגלית?</li>
          </ul>
          <p className={s.punch}>
            זה לא את.<br />
            פשוט אף פעם לא היה לך זמן לשבת על זה.<br />
            עם כל מה שיש לנו בראש.
          </p>
        </div>
      </section>

      {/* ─── צ'אט מול עובד ─── */}
      <section className={`${s.section} ${s.slant}`}>
        <div className={`${s.container} ${s.center} ${s.reveal}`}>
          <h2 className={s.h2}>צ׳אט עונה לך.<br /><em>Claude Code עושה בשבילך.</em></h2>
          <div className={s.vs}>
            <div className={s.vsCol}>
              <div className={s.vsHead}>בצ׳אט רגיל</div>
              <ul>
                <li>את שואלת, הוא עונה</li>
                <li>את מעתיקה ומדביקה</li>
                <li>את מעצבת, מסדרת ושומרת</li>
                <li>בסוף היום, מי שעובדת זו את</li>
              </ul>
            </div>
            <div className={`${s.vsCol} ${s.vsOn}`}>
              <div className={s.vsHead}>עם Claude Code</div>
              <ul>
                <li>את מבקשת, בעברית</li>
                <li>הוא בונה את הקובץ, הדף או הסרטון</li>
                <li>שומר אצלך במחשב, ומתקן לפי מה שתגידי</li>
                <li>את רק מאשרת</li>
              </ul>
            </div>
          </div>
          <p className={s.p} style={{ marginTop: 34 }}>{L(`
            אם את יודעת לכתוב הודעה,
            את יודעת לעבוד איתו.`)}
          </p>
        </div>
      </section>

      {/* ─── הסוד: סקילים ─── */}
      <section className={`${s.section} ${s.pain} ${s.slantR}`}>
        <div className={`${s.narrow} ${s.center} ${s.reveal}`}>
          <span className={s.eyebrow}>הסוד שלא מספרים לך</span>
          <h2 className={s.h2}>גם עובד מוכשר<br /><em>צריך הדרכה.</em></h2>
          <p className={s.p}>{L(`
            כשמתחילים עם קלוד מאפס,
            צריך לאמן אותו.
            להסביר לו שוב,
            ושוב,
            ושוב,
            עד שהתוצאה באמת מוצלחת.`)}
          </p>
          <p className={s.p}>{L(`
            את האימון הזה שומרים
            בתוך ״סקילים״ (skills).
            סקיל זה דף הוראות קבוע
            שהוא קורא לפני כל משימה,
            כדי לעשות אותה כמו שצריך.`)}
          </p>
          <p className={s.punch} style={{ marginTop: 40 }}>או במילים של מטבח:</p>
          <ul className={s.questions} style={{ textAlign: "right" }}>
            <li>
              <b style={{ display: "block", marginBottom: 6 }}>📖 קלוד רגיל = ספר מתכונים שמדבר</b>
              {L(`
                את שואלת איך מכינים עוגת שוקולד,
                והוא עונה לך את המתכון.
                אבל מי שמערבבת, אופה ושוטפת? את.`)}
            </li>
            <li>
              <b style={{ display: "block", marginBottom: 6 }}>🥣 Claude Code = בשלנית שבאה אלייך למטבח</b>
              {L(`
                את אומרת ״תכיני עוגת שוקולד״,
                והיא מערבבת ואופה.
                בסוף העוגה כבר עומדת על השיש.`)}
            </li>
            <li>
              <b style={{ display: "block", marginBottom: 6 }}>📒 הסקילים = המחברת של סבתא</b>
              {L(`
                גם בשלנית טובה, בפעם הראשונה,
                תכין עוגה רגילה, כמו של כולם.
                עם המחברת של סבתא וכל הסודות הקטנים,
                העוגה יוצאת בדיוק כמו שאת אוהבת.`)}
            </li>
          </ul>
          <div className={s.vs}>
            <div className={s.vsCol}>
              <div className={s.vsHead}>בלי סקילים</div>
              <ul>
                <li>תוצאה גנרית וצעקנית</li>
                <li>רואים מיד שבינה מלאכותית עשתה את זה</li>
                <li>מסבירים לו מחדש כל פעם</li>
                <li>יוצא חובבני</li>
              </ul>
            </div>
            <div className={`${s.vsCol} ${s.vsOn}`}>
              <div className={s.vsHead}>עם הסקילים שלי</div>
              <ul>
                <li>גרפיקה, אתר וסרטונים ברמה</li>
                <li>קודם שואל שאלות עלייך ועל העסק</li>
                <li>זוכר איך עושים, כל פעם מחדש</li>
                <li>יוצא יפה ומקצועי</li>
              </ul>
            </div>
          </div>
          <p className={s.p} style={{ marginTop: 34 }}>{L(`
            אפשר לאמן אותו לבד.
            זה פשוט לוקח זמן ועבודה.
            וגם ההתקנה עצמה
            היא לא רק ללחוץ ״הורדה״:
            צריך לדעת מה להוריד,
            איך להתקין ומה להגדיר.`)}
          </p>
          <p className={s.punch}>
            את כל זה כבר עשיתי בשבילך.<br />
            אני לא נותנת לך עוד ספר מתכונים.<br />
            אני שולחת לך בשלנית עד הבית,<br />
            עם המחברת שכתבתי חצי שנה.
          </p>
        </div>
      </section>

      {/* ─── החידוש ─── */}
      <section className={`${s.section} ${s.slant}`}>
        <div className={`${s.narrow} ${s.center} ${s.reveal}`}>
          <span className={s.eyebrow}>מה החידוש כאן</span>
          <div className={s.nots}><span>סדנה</span><span>שיעורי לייב</span><span>התקנות</span><span>הסברים ארוכים</span></div>
          <h2 className={s.h2}>לא לומדים.<br /><em>מקבלים.</em></h2>
          <p className={s.p}>{L(`
            כבר חצי שנה אני עובדת
            עם Claude Code כל יום.
            מיילים, דוחות ללקוחות,
            מערכות, סרטונים.`)}
          </p>
          <p className={s.p}>{L(`
            כל מה שלמדתי, ניסיתי,
            תיקנתי ודייקתי,
            הכנסתי לכלים מוכנים.
            ובניתי התקנה שעושה הכל לבד.`)}
          </p>
          <p className={s.p}>{L(`
            את לא צריכה ללמוד
            את מה שאני למדתי.
            את מקבלת את זה מוכן,
            בלחיצת כפתור.`)}
          </p>
          <p className={s.bigQuote}>
            את מקבלת <em>כוח של מתכנתת בכירה.</em><br />
            הוא כותב, בונה ומתקן.<br />
            את מבקשת, בעברית.
          </p>
        </div>
        <div className={`${s.container} ${s.reveal}`}>
          <div className={s.stats}>
            <div><b>1</b><span>קובץ להתקנה</span></div>
            <div><b>{N}</b><span>כלים מוכנים</span></div>
            <div><b>0</b><span>שורות קוד</span></div>
            <div><b>100%</b><span>מהכלים בעברית</span></div>
          </div>
        </div>
      </section>

      {/* ─── מה הוא יעשה היום ─── */}
      <section className={`${s.section} ${s.today} ${s.slantR}`}>
        <div className={`${s.container} ${s.center} ${s.reveal}`}>
          <h2 className={s.h2}>מה העובד החדש שלך<br />יעשה היום?</h2>
          <div className={s.tabs} role="tablist">
            <button role="tab" aria-selected={tab === "home"} className={`${s.tab} ${tab === "home" ? s.tabOn : ""}`} onClick={() => setTab("home")}>לבית</button>
            <button role="tab" aria-selected={tab === "biz"} className={`${s.tab} ${tab === "biz" ? s.tabOn : ""}`} onClick={() => setTab("biz")}>לעסק ולעבודה</button>
          </div>
          <div className={s.grid}>
            {tasks.map((x) => (
              <div key={x.t} className={s.task}>
                <div className={s.taskTitle}>{x.t}</div>
                <div className={s.bubble}>״{x.ask}״</div>
                {x.tag ? <span className={s.tag}>{x.tag}</span> : null}
              </div>
            ))}
          </div>
          <p className={s.more}>וזו רק ההתחלה. מכאן, השמיים הם הגבול.</p>
        </div>
      </section>

      {/* ─── במקום מי ─── */}
      <section className={`${s.section} ${s.slant}`}>
        <div className={`${s.narrow} ${s.center} ${s.reveal}`}>
          <h2 className={s.h2}>עד היום, בשביל כל זה<br />היית צריכה <em>שישה אנשים.</em></h2>
          <div className={s.team}>
            {["מעצבת גרפית", "בונת אתרים", "עורכת סרטונים", "קופירייטרית", "מתכנתת", "מזכירה"].map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
          <p className={s.bigQuote}>היום את צריכה<br /><em>לבקש.</em></p>
        </div>
      </section>

      {/* ─── הוכחה ─── */}
      <section className={`${s.section} ${s.proof} ${s.slantR}`}>
        <div className={`${s.narrow} ${s.reveal}`}>
          <h2 className={s.h2}>רוצה הוכחה?<br />את מסתכלת עליה.</h2>
          <p className={s.p}>{L(`
            הדף הזה, הלוגו עם נעל הבית
            והאנימציה הזו
            נבנו עם Claude Code.
            בלי מעצבת ובלי מתכנת.
            אני ביקשתי, הוא בנה.`)}
          </p>
          <video className={s.proofVideo} src="/claude-banaalei-bayit/logo-anim.mp4" poster="/claude-banaalei-bayit/logo-anim-poster.jpg" autoPlay muted loop playsInline />
          <div className={s.proofList}>
            <span>הלוגו</span><span>האנימציה</span><span>הדף הזה</span><span>{N} הכלים</span><span>ההתקנה בלחיצה</span>
          </div>
        </div>
        <div className={`${s.container} ${s.reveal}`}>
          <h3 className={s.h3}>ככה נולד הלוגו, בשלושה סבבים</h3>
          <div className={s.journey}>
            <figure><img src="/claude-banaalei-bayit/journey-1.webp" alt="הניסיון הראשון ללוגו" /><figcaption>הניסיון הראשון. לא אהבתי.</figcaption></figure>
            <figure><img src="/claude-banaalei-bayit/journey-2.webp" alt="סבב שני של הלוגו" /><figcaption>ביקשתי ״יותר וואו״, בצבעים שלי.</figcaption></figure>
            <figure><img src="/claude-banaalei-bayit/journey-3.webp" alt="הלוגו הסופי" /><figcaption>ביקשתי זכוכית. וזה הלוגו.</figcaption></figure>
          </div>
        </div>
        <div className={s.narrow}>
          <p className={s.p}>{L(`
            ככה זה עובד באמת:
            הוא מציע, את אומרת מה לשנות,
            והוא מתקן. עד שזה בדיוק מה שרצית.`)}
          </p>
        </div>
      </section>

      {/* ─── מה מקבלים ─── */}
      <section className={`${s.section} ${s.slant}`}>
        <div className={`${s.container} ${s.center} ${s.reveal}`}>
          <span className={s.eyebrow}>מה מקבלים</span>
          <h2 className={s.h2}>{N} כלים מוכנים.<br />כל אחד מתחיל בשאלות עלייך.</h2>
          <p className={s.p}>{L(`
            לפני שהוא מתחיל, הוא שואל:
            מה המטרה, למי זה, ואיך זה צריך להרגיש.
            ככה יוצא משהו שמתאים לך,
            ולא עוד תבנית.`)}</p>
          <div className={s.homeSkill}>
            <b>{skills[0].n}</b> · {skills[0].d}
          </div>
          <div className={s.featured}>
            {featured.map((f) => (
              <div key={f.n} className={s.feat}>
                <div className={s.featMedia}>
                  {f.video
                    ? <video src={f.video} poster={f.poster} autoPlay muted loop playsInline />
                    : <img src={f.img} alt={f.n} />}
                  <span className={s.featNote}>{f.note}</span>
                </div>
                <div className={s.featBody}>
                  <div className={s.featName}>{f.n}</div>
                  <div className={s.featDesc}>{f.d}</div>
                </div>
              </div>
            ))}
          </div>
          <div className={s.skills}>
            {skills.slice(1).filter((k) => !featuredNames.includes(k.n)).map((k, i) => (
              <div key={k.n} className={s.skill}>
                <span className={s.skillNum}>{i + 5}</span>
                <div>
                  <div className={s.skillName}>
                    {k.n}
                    {k.paid ? <span className={s.paid}>דורש {k.paid}</span> : null}
                  </div>
                  <div className={s.skillDesc}>{k.d}</div>
                </div>
              </div>
            ))}
          </div>
          <div className={s.extras}>
            <div className={s.extra}><b>התקנה בלחיצה אחת</b>כל התוכנות, הכלים וההגדרות. רק כמה אישורים פשוטים בדרך.</div>
            <div className={s.extra}><b>עוזר שמכיר אותך</b>שאלון קצר בהתקנה, והוא יודע איך לפנות אלייך ומה העסק שלך.</div>
            <div className={s.extra}><b>הכל בעברית</b>את כותבת בעברית, והוא עונה בעברית. על המודלים החזקים של קלוד.</div>
            <div className={s.extra}><b>בטוח</b>מוגדר לטיוטות בלבד, שואל לפני מחיקה, והמפתחות שלך אצלך.</div>
            <div className={s.extra}><b>בודקת איכות מובנית</b>לפני שתוצר מגיע אלייך, בודקת נפרדת עוברת עליו. מה שלא תקין - מתוקן.</div>
          </div>
        </div>
      </section>

      {/* ─── איך זה עובד ─── */}
      <section className={`${s.section} ${s.steps3} ${s.slantR}`}>
        <div className={`${s.container} ${s.center} ${s.reveal}`}>
          <h2 className={s.h2}>שלושה צעדים, וזהו.</h2>
          <div className={s.steps}>
            <div className={s.step}><div className={s.stepN}>1</div><div className={s.stepT}>קונה</div><div className={s.stepD}>מיד אחרי התשלום מגיע אלייך מייל עם קישור אישי להורדה וכל השלבים.</div></div>
            <div className={s.step}><div className={s.stepN}>2</div><div className={s.stepT}>לוחצת פעמיים</div><div className={s.stepD}>על קובץ אחד. מאשרת כמה חלונות קטנים, וההתקנה עושה את השאר. בינתיים אפשר להכין קפה.</div></div>
            <div className={s.step}><div className={s.stepN}>3</div><div className={s.stepT}>מבקשת</div><div className={s.stepD}>מתחברת לחשבון קלוד וכותבת: ״מה אפשר לעשות כאן?״. מכאן הוא איתך.</div></div>
          </div>
        </div>
      </section>

      {/* ─── למי זה ─── */}
      <section className={`${s.section} ${s.slant}`}>
        <div className={`${s.container} ${s.center} ${s.reveal}`}>
          <h2 className={s.h2}>למי זה מתאים?</h2>
          <div className={s.fit}>
            <div className={s.fitYes}>
              <div className={s.fitHead}>זה בשבילך אם</div>
              <ul>
                <li>את רוצה לא להישאר מאחור, בלי להפוך למתכנתת</li>
                <li>אין לך סבלנות להתקנות, לשיעורים ולהסברים</li>
                <li>יש לך עסק, עבודה או בית, וחסרות לך ידיים</li>
                <li>יש לך רעיונות, וחסר מי שיבצע אותם</li>
              </ul>
            </div>
            <div className={s.fitNo}>
              <div className={s.fitHead}>זה פחות בשבילך אם</div>
              <ul>
                <li>יש לך מחשב Mac (כרגע זה רק ל-Windows)</li>
                <li>את מחפשת כפתור קסם בלי לבקש כלום</li>
                <li>את מעדיפה ללמוד הכל לבד, מאפס</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── מחיר ─── */}
      <section id="price" className={`${s.section} ${s.price} ${s.slantR}`}>
        <div className={`${s.container} ${s.priceGrid}`}>
          <div className={s.bundle}>
            <img src="/claude-banaalei-bayit/bundle.webp" alt="המארז של קלוד בנעלי בית, ומחשב נייד שהכלים עובדים בו" />
          </div>
          <div className={s.priceCard}>
            <span className={s.badge}>{early ? "מבצע ל-24 שעות" : "מחיר השקה"}</span>
            <div className={s.amount}>{early && <s className={s.was}>{PRICE}</s>}{price}<small>₪</small></div>
            {early && <div className={s.earlyNote}>במקום {PRICE} ₪, {EARLY_LABEL}</div>}
            <div className={s.once}>תשלום אחד. ההתקנה ו-{N} הכלים.<br />בהמשך המחיר יעלה.</div>
            <ul className={s.includes}>
              <li>התקנה בלחיצה וכמה אישורים פשוטים, כולל כל התוכנות</li>
              <li>{N} כלים מוכנים בעברית</li>
              <li>בודקת איכות לכל תוצר, לפני שהוא מגיע אלייך</li>
              <li>שאלון היכרות, כדי שיכיר אותך ואת העסק</li>
              <li>הוראות התקנה ברורות, צעד אחרי צעד</li>
              <li>מענה לשאלות במייל</li>
            </ul>
            <Cta where="price" label={`אני רוצה אותו - ${price} ₪`} onTrack={track} />
            <p className={s.fine}>
              לשימוש יידרש מנוי לקלוד, 20 דולר לחודש (לפני מס, אם חל)<br />
              למחשבי Windows 10 ו-11 · מוצר דיגיטלי<br />
              שאלה לפני שקונים? <a href={`mailto:${EMAIL}`}>כתבי לי</a>
            </p>
          </div>
        </div>
      </section>

      {/* ─── שאלות ─── */}
      <section className={`${s.section} ${s.slant}`}>
        <div className={`${s.container} ${s.center}`}>
          <h2 className={s.h2}>שאלות שכנראה עולות לך</h2>
          <div className={s.faq} style={{ textAlign: "right" }}>
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ─── סיום ─── */}
      <section className={`${s.section} ${s.final} ${s.slantR}`}>
        <div className={s.narrow}>
          <h2 className={s.h2}>את כבר משתדלת מספיק.<br />הגיע הזמן שמישהו יעבוד בשבילך.</h2>
          <p className={s.p} style={{ color: "rgba(255,255,255,.82)" }}>
            בעוד כמה דקות הוא יכול להיות על המחשב שלך.
          </p>
          <Cta where="final" label="כן, אני רוצה עובד כזה" onTrack={track} />
        </div>
      </section>

      <a className={`${s.sticky} ${showSticky ? s.stickyOn : ""}`} href={CARDCOM_URL} onClick={() => track("sticky")}>
        <span>קלוד בנעלי בית · {price} ₪</span>
        <b>אני רוצה ←</b>
      </a>

      <footer className={s.footer}>
        <div>
          המוצר אינו קשור לחברת Anthropic ואינו מטעמה. Claude ו-Claude Code הם סימנים מסחריים של Anthropic.<br />
          התוצאות משתנות מאדם לאדם. · <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </div>
      </footer>
    </main>
  );
}
