import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

// רשימת המתנה לסדנת קלוד (מצב צבירה) - מדף /sadna-claude.
// 1. אם RAVMESSER_CLAUDE_WORKSHOP_FORM_ID מוגדר - הנרשמת נכנסת לרשימה "סדנת קלוד - מתעניינות" ברב-מסר.
// 2. בכל מקרה - מייל לרבקי עם השם, המייל ומה היא רוצה שקלוד יעשה (כדי לבנות את הסדנה לפי הביקוש),
//    וכך אף נרשמת לא הולכת לאיבוד גם אם רב-מסר לא מוגדר או נכשל.

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const ALLOWED = ["מכתבים ומיילים מסודרים", "טבלאות ותקציב לבית", "דף נחיתה או אתר לעסק", "סיכום מסמכים ארוכים", "משהו אחר"];

async function notifyRivky(name: string, email: string, wants: string[], other: string, ravmesser: string) {
  if (!process.env.RESEND_API_KEY) return false;
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: "אתר מצב צבירה <noreply@matzavtzvira.co.il>",
      to: "matzavtzvira@gmail.com",
      subject: `נרשמה לסדנת קלוד: ${name}`,
      html: `<div dir="rtl" style="font-family: Arial, sans-serif; font-size: 16px;">
        <p>נרשמה חדשה לרשימת ההמתנה של <b>סדנת קלוד</b>.</p>
        <p>שם: <b>${esc(name)}</b><br>מייל: <b>${esc(email)}</b></p>
        <p>מה היא רוצה שקלוד יעשה בשבילה: <b>${esc(wants.join(", ") || "לא סימנה")}</b>${other ? `<br>במילים שלה: ${esc(other)}` : ""}</p>
        <p style="color:#888;font-size:13px;">רב-מסר: ${esc(ravmesser)}</p>
      </div>`,
    });
    return true;
  } catch (err) {
    console.error("Claude workshop notify failed:", err);
    return false;
  }
}

export async function POST(req: NextRequest) {
  let name = "";
  let email = "";
  let wants: string[] = [];
  let other = "";
  try {
    const body = await req.json();
    name = String(body.name || "").trim().slice(0, 100);
    email = String(body.email || "").trim().slice(0, 200);
    wants = Array.isArray(body.wants) ? body.wants.map(String).filter((w: string) => ALLOWED.includes(w)) : [];
    other = String(body.other || "").trim().slice(0, 300);
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  let ravmesser = "לא מוגדר עדיין - להוסיף ידנית לרשימה";
  const formId = process.env.RAVMESSER_CLAUDE_WORKSHOP_FORM_ID;
  if (formId) {
    try {
      const params = new URLSearchParams({
        "fields[subscribers_name]": name,
        "fields[subscribers_email]": email,
        form_id: formId,
        encoding: "UTF-8",
      });
      const res = await fetch("https://subscribe.responder.co.il", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });
      const text = await res.text();
      ravmesser = !res.ok || text.includes("Error initializing class") ? "שגיאה - להוסיף ידנית לרשימה" : "נכנסה אוטומטית לרשימה";
      if (ravmesser.startsWith("שגיאה")) console.error("Responder error (claude workshop):", res.status, text.slice(0, 300));
    } catch (err) {
      console.error("Responder connection error (claude workshop):", err);
      ravmesser = "שגיאת חיבור - להוסיף ידנית לרשימה";
    }
  }

  const notified = await notifyRivky(name, email, wants, other, ravmesser);
  if (ravmesser === "נכנסה אוטומטית לרשימה" || notified) return NextResponse.json({ ok: true });
  return NextResponse.json({ error: "Signup failed" }, { status: 502 });
}
