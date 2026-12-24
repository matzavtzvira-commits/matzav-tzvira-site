import type { Metadata } from "next";
import { verifyCbbToken } from "@/lib/cbb/delivery";
import { CBB_PACKAGE } from "@/lib/cbb/package-data";
import CopyAsk from "./CopyAsk";
import s from "./members.module.css";
import { CLAUDE_PLANS, FAQ, FILTER_SITES, SKILLS, STEPS, SUPPORT, TOOL_SITES, UPDATES } from "./content";

export const metadata: Metadata = {
  title: "האזור האישי | קלוד בנעלי בית",
  robots: { index: false, follow: false },
};

// "2026-12-23" -> "23.12.2026"
function heDate(v: string): string {
  const [y, m, d] = v.split("-");
  return y && m && d ? `${d}.${m}.${y}` : v;
}

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ t?: string; e?: string }> }) {
  const { t } = await searchParams;
  const v = verifyCbbToken(t);

  if (!v.ok) {
    return (
      <main className={s.page}>
        <div className={`${s.wrap} ${s.errorBox}`}>
          <h1 className={s.h1}>הקישור לא תקין</h1>
          <p className={s.lead}>כדאי להעתיק את הקישור מהמייל במלואו,<br />או ללחוץ שוב על הכפתור שבמייל.</p>
          <p className={s.lead}>עדיין לא נפתח? כתבי לי ואשלח קישור חדש:<br /><a className={s.link} href={`mailto:${SUPPORT}`}>{SUPPORT}</a></p>
        </div>
      </main>
    );
  }

  const href = `/api/cbb-download?t=${encodeURIComponent(t!)}`;
  const version = heDate(CBB_PACKAGE.version);

  return (
    <main className={s.page}>
      <div className={s.wrap}>
        <header className={s.hero}>
          <div className={s.shoe}><img src="/claude-banaalei-bayit/slipper.webp" alt="" /></div>
          <p className={s.kicker}>האזור האישי שלך</p>
          <h1 className={s.h1}>קלוד <em>בנעלי בית</em></h1>
          <div className={s.pill}><span className={s.dot} />הגרסה העדכנית: {version}</div>
          <div>
            <a href={href} className={s.cta}>להורדת הגרסה העדכנית</a>
          </div>
          <p className={s.ctaNote}>
            כבר התקנת? מורידים ומתקינים שוב.<br />
            זה מעדכן הכל, ולא מוחק שום דבר שיצרת.
          </p>
          <nav className={s.nav}>
            <a href="#new">מה חדש</a>
            <a href="#install">התקנה</a>
            <a href="#tools">{SKILLS.length} הכלים</a>
            <a href="#faq">כשמשהו לא ברור</a>
          </nav>
        </header>

        <section id="new" className={s.section}>
          <h2 className={s.h2}>מה חדש</h2>
          <p className={s.lead}>בכל עדכון תופיע כאן שורה. ראית משהו חדש? כדאי להוריד שוב.</p>
          <div className={s.glass}>
            {UPDATES.map((u, i) => (
              <div key={u.date} className={s.update}>
                <div className={s.date}>{u.date}{i === 0 ? <span className={s.new}>חדש</span> : null}</div>
                <ul>{u.items.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section id="install" className={s.section}>
          <h2 className={s.h2}>ההתקנה, צעד אחרי צעד</h2>
          <p className={s.lead}>ההתקנה נעשית במחשב (Windows), לא בטלפון.</p>
          <div className={s.twoCol}>
            <div className={s.glass}>
              {STEPS.map(([title, text], i) => (
                <div key={title} className={s.step}>
                  <span className={s.num}>{i + 1}</span>
                  <span className={s.stepText}><b>{title}</b><br />{text}</span>
                </div>
              ))}
            </div>
            <div className={`${s.glass} ${s.side}`}>
              <p><b>לפני שמתחילים: מנוי לקלוד.</b><br />בסוף ההתקנה מתחברים איתו.<br />המסלול הבסיסי (Pro) עולה<br />20 דולר לחודש, לפני מס.</p>
              <p><a className={s.btnSmall} href={CLAUDE_PLANS} target="_blank" rel="noopener noreferrer">לפתיחת מנוי לקלוד</a></p>
              <p className={s.muted}>כבר יש לך מנוי? אפשר לדלג.</p>
              <p><b>רוצה את זה על נייר?</b><br />עם תמונה של כל מסך:<br />
                <a className={s.link} href="/claude-banaalei-bayit/install-guide.pdf" target="_blank" rel="noopener noreferrer">מדריך התקנה להדפסה (PDF)</a>
              </p>
              <details className={s.details}>
                <summary>יש סינון באינטרנט?</summary>
                <p className={s.muted}>לשלוח לספק הסינון לפני ההתקנה, ולבקש לפתוח:</p>
                <div className={s.sites}>{FILTER_SITES.map((l) => <div key={l}>{l}</div>)}</div>
                <p className={s.muted}>ולעבודה עם הכלים:</p>
                <div className={s.sites}>{TOOL_SITES.map((l) => <div key={l}>{l}</div>)}</div>
                <p className={s.muted}>ואם בכל זאת משהו ייחסם, ההתקנה תכתוב בדיוק מה לבקש.</p>
              </details>
            </div>
          </div>
        </section>

        <section id="tools" className={s.section}>
          <h2 className={s.h2}>{SKILLS.length} הכלים, ואיך מבקשים</h2>
          <p className={s.lead}>
            לא צריך ללמוד אותם מראש. מעתיקים את הבקשה, מדביקים בחלון של קלוד, ולוחצים Enter.<br />
            כל כלי מתחיל בכמה שאלות קצרות, ומוביל צעד אחרי צעד. ואפשר לבקש גם במילים שלך.
          </p>
          <div className={s.grid}>
            {SKILLS.map((k, i) => (
              <article key={k.name} className={`${s.tool} ${i === 0 ? s.toolFirst : ""}`}>
                <div className={s.toolHead}>
                  <span className={s.badge}>{i === 0 ? "★" : i}</span>
                  <h3 className={s.toolName}>{k.name}</h3>
                </div>
                <p className={s.toolWhat}>{k.what}</p>
                {k.note ? <p className={s.note}>{k.note}</p> : null}
                <CopyAsk text={k.ask} />
              </article>
            ))}
          </div>
        </section>

        <section id="faq" className={s.section}>
          <h2 className={s.h2}>כשמשהו לא ברור</h2>
          <p className={s.lead}>התשובות לשאלות שהכי חוזרות.</p>
          {FAQ.map((f) => (
            <details key={f.q} className={s.faq}>
              <summary>{f.q}</summary>
              {f.a.map((x) => <p key={x}>{x}</p>)}
            </details>
          ))}
        </section>

        <footer className={s.footer}>
          נתקעת? כתבי לי, ואני חוזרת אלייך:<br />
          <a className={s.link} href={`mailto:${SUPPORT}`}>{SUPPORT}</a>
          <small>
            הדף הזה אישי, ומיועד לשימוש של הקונה בלבד. אין להעביר, למכור או לשתף את הקובץ או את הקישור.<br />
            Claude ו-Claude Code הם סימנים מסחריים של Anthropic. המוצר אינו קשור ל-Anthropic.
          </small>
        </footer>
      </div>
    </main>
  );
}
