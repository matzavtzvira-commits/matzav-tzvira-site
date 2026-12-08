import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

// הרשמה מדף /boomerang (קהילת בומרנג - מדריך חיסכון לכל ילד).
// הנרשמת נכנסת לטופס רב-מסר RAVMESSER_BOOMERANG_FORM_ID, ומשם לרצף שהמייל הראשון בו הוא המדריך.
// אם הטופס לא מוגדר עדיין או שרב-מסר נכשל - הפרטים נשלחים במייל לרבקי, כדי שאף נרשמת לא תלך לאיבוד.

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function notifyFallback(name: string, email: string, reason: string) {
  if (!process.env.RESEND_API_KEY) return false;
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: "אתר מצב צבירה <noreply@matzavtzvira.co.il>",
      to: "matzavtzvira@gmail.com",
      subject: `נרשמת מבומרנג (לא נכנסה לרב-מסר): ${name}`,
      html: `<div dir="rtl" style="font-family: Arial, sans-serif; font-size: 16px;">
        <p>נרשמת חדשה מדף בומרנג <b>לא נכנסה אוטומטית לרב-מסר</b> (${esc(reason)}).</p>
        <p>צריך להוסיף אותה ידנית לרשימה ולשלוח לה את המדריך:</p>
        <p>שם: <b>${esc(name)}</b><br>מייל: <b>${esc(email)}</b></p>
      </div>`,
    });
    return true;
  } catch (err) {
    console.error("Boomerang fallback email failed:", err);
    return false;
  }
}

export async function POST(req: NextRequest) {
  let name = "";
  let email = "";
  try {
    const body = await req.json();
    name = String(body.name || "").trim().slice(0, 100);
    email = String(body.email || "").trim().slice(0, 200);
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  const formId = process.env.RAVMESSER_BOOMERANG_FORM_ID;
  if (!formId) {
    console.error("RAVMESSER_BOOMERANG_FORM_ID is not set");
    const saved = await notifyFallback(name, email, "טופס רב-מסר עוד לא מוגדר");
    return saved
      ? NextResponse.json({ ok: true, fallback: true })
      : NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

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
    if (!res.ok || text.includes("Error initializing class")) {
      console.error("Responder subscription error (boomerang):", res.status, text.slice(0, 300));
      const saved = await notifyFallback(name, email, "רב-מסר החזיר שגיאה");
      return saved
        ? NextResponse.json({ ok: true, fallback: true })
        : NextResponse.json({ error: "Subscription failed" }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Boomerang signup error:", err);
    const saved = await notifyFallback(name, email, "שגיאת חיבור לרב-מסר");
    return saved
      ? NextResponse.json({ ok: true, fallback: true })
      : NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
