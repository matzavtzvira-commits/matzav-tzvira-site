import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ImapFlow } from "imapflow";
import { Resend } from "resend";

// Daily (see vercel.json): women who can't open links write "הר הכסף", "החזר מס" or "מדריך" by email
// instead of signing up on /boomerang. This finds those emails in the business Gmail and
// signs each writer up to the Boomerang list through the same Rav Messer form as the page,
// so the welcome email with the two guides goes out to her automatically.
//
// - A writer already active in the Boomerang list is not signed up again (that would reset
//   her sequence and send the welcome twice).
// - A writer who unsubscribed from Boomerang is not re-added: she goes to Rivky to decide.
// - An email that mentions the keyword only deep inside a long text goes to Rivky as well.
// - Every handled email gets a Gmail label, so it is never handled twice.
// - Never on Shabbat (Israel time), because signing up sends an email right away.
// - A short report goes to Rivky only when someone was added or needs her.
// ?dry=1 returns what would happen, without signing up, labelling or emailing.
export const maxDuration = 60;

const BOOMERANG_LIST = "1518049";
const BUSINESS_EMAIL = "matzavtzvira@gmail.com";
const LABEL_DONE = "בומרנג-נוספה";
const LABEL_REVIEW = "בומרנג-לבדיקה";
const LOOKBACK = "21d";
const MAX_PER_RUN = 40;
const KEYWORDS = ["הר הכסף", "הר כסף", "מדריך", "מדריכים", "החזר מס"];
// Senders that are never a reader asking for the guide.
const SKIP_SENDER = /(noreply|no-reply|donotreply|mailer-daemon|responder|menifaschool|sh\.menifa|google\.com|vercel|resend|matzavtzvira)/i;

type Sub = { NAME?: string; EMAIL?: string; STATUS?: number | string };
type Found = { uid: number; email: string; name: string; subject: string; head: string; date: string };
type Outcome = Found & { action: "added" | "already" | "review"; reason?: string };

function rmAuth() {
  const { RAVMESSER_CLIENT_TOKEN: ck, RAVMESSER_CLIENT_SECRET: cs, RAVMESSER_USER_TOKEN: uk, RAVMESSER_USER_SECRET: us } = process.env;
  if (!ck || !cs || !uk || !us) throw new Error("Rav Messer not configured");
  const md5 = (s: string) => crypto.createHash("md5").update(s).digest("hex");
  const nonce = crypto.randomBytes(8).toString("hex");
  return `c_key=${ck},c_secret=${md5(cs + nonce)},u_key=${uk},u_secret=${md5(us + nonce)},nonce=${nonce},timestamp=${Math.floor(Date.now() / 1000)}`;
}

async function allSubs(list: string): Promise<Sub[]> {
  const out: Sub[] = [];
  for (let offset = 0; offset < 20000; offset += 500) {
    const res = await fetch(`https://api.responder.co.il/main/lists/${list}/subscribers?limit=500&offset=${offset}`, {
      headers: { Authorization: rmAuth() }, signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`Rav Messer ${res.status} (list ${list})`);
    const data = await res.json();
    const page: Sub[] = Array.isArray(data) ? data : data.SUBSCRIBERS || [];
    out.push(...page);
    if (page.length < 500) break;
  }
  return out;
}

// Same path as the /boomerang page, so the list's welcome sequence fires.
async function subscribe(name: string, email: string): Promise<boolean> {
  const formId = process.env.RAVMESSER_BOOMERANG_FORM_ID;
  if (!formId) return false;
  const res = await fetch("https://subscribe.responder.co.il", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      "fields[subscribers_name]": name,
      "fields[subscribers_email]": email,
      form_id: formId,
      encoding: "UTF-8",
    }).toString(),
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  return res.ok && !text.includes("Error initializing class");
}

// The reader's own words: the plain text without the quoted thread below it.
function ownText(plain: string): string {
  const lines = plain.replace(/\r/g, "").split("\n");
  const out: string[] = [];
  for (const l of lines) {
    if (/^\s*>/.test(l)) break;
    if (/^(On .+wrote:|ב.+כתב(ה)?:|‫?בתאריך .+)$/.test(l.trim())) break;
    if (/^-{2,}\s*(Original Message|הודעה מקורית)/i.test(l.trim())) break;
    out.push(l);
  }
  return out.join("\n").replace(/\s+/g, " ").trim();
}

function israelNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }));
}

const hasKeyword = (s: string) => KEYWORDS.some((k) => s.includes(k));

// request: she asked for the guide ("הר הכסף" as a short subject, or a short note with it).
// review: the word is in her own words, but inside a longer email - Rivky decides.
// ignore: the word is only in the quoted thread (a reply to one of our emails, and so on).
function classify(f: Found): "request" | "review" | "ignore" {
  const isReply = /^\s*(re|fw|fwd|השב|הועבר)\s*:/i.test(f.subject);
  if (!isReply && hasKeyword(f.subject) && f.subject.length <= 40) return "request";
  if (hasKeyword(f.head) && f.head.length <= 80) return "request";
  // A long reply in a thread is a conversation (a question, another newsletter), not a request.
  if (hasKeyword(f.head) && !isReply) return "review";
  return "ignore";
}

async function findRequests(client: ImapFlow): Promise<Found[]> {
  const boxes = await client.list();
  const all = boxes.find((b) => b.specialUse === "\\All")?.path || "INBOX";
  const lock = await client.getMailboxLock(all);
  try {
    const query = `newer_than:${LOOKBACK} -from:me -category:promotions -category:social -category:updates -category:forums -label:${LABEL_DONE} -label:${LABEL_REVIEW} {"הר הכסף" "הר כסף" מדריך מדריכים "החזר מס"}`;
    const uids = await client.search({ gmraw: query }, { uid: true });
    if (!Array.isArray(uids) || !uids.length) return [];
    const found: Found[] = [];
    for (const uid of uids.slice(-MAX_PER_RUN)) {
      const msg = await client.fetchOne(String(uid), { envelope: true, bodyStructure: true, headers: ["list-unsubscribe", "list-id"] }, { uid: true });
      if (!msg || !msg.envelope) continue;
      const from = msg.envelope.from?.[0];
      const email = (from?.address || "").trim().toLowerCase();
      if (!email || SKIP_SENDER.test(email)) continue;
      // Newsletters and mailing lists are never a reader asking for the guide.
      if (msg.headers && msg.headers.toString().trim()) continue;

      // Find the text/plain part and download only that.
      let plainPart: string | undefined;
      const walk = (node: { type?: string; part?: string; childNodes?: unknown[] } | undefined) => {
        if (!node || plainPart) return;
        if (node.type === "text/plain") plainPart = node.part || "1";
        for (const c of (node.childNodes || []) as typeof node[]) walk(c);
      };
      walk(msg.bodyStructure as never);
      let head = "";
      if (plainPart) {
        const { content } = await client.download(String(uid), plainPart, { uid: true, maxBytes: 20000 });
        const chunks: Buffer[] = [];
        if (content) for await (const c of content) chunks.push(Buffer.from(c));
        head = ownText(Buffer.concat(chunks).toString("utf8")).slice(0, 600);
      }
      found.push({
        uid,
        email,
        name: (from?.name || "").trim() || email.split("@")[0],
        subject: (msg.envelope.subject || "").trim(),
        head,
        date: msg.envelope.date ? new Date(msg.envelope.date).toISOString() : "",
      });
    }
    return found;
  } finally {
    lock.release();
  }
}

async function labelMessages(client: ImapFlow, outcomes: Outcome[]) {
  const boxes = await client.list();
  const all = boxes.find((b) => b.specialUse === "\\All")?.path || "INBOX";
  const lock = await client.getMailboxLock(all);
  try {
    for (const o of outcomes) {
      const label = o.action === "review" ? LABEL_REVIEW : LABEL_DONE;
      await client.messageFlagsAdd(String(o.uid), [label], { uid: true, useLabels: true });
    }
  } finally {
    lock.release();
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function report(outcomes: Outcome[]) {
  const added = outcomes.filter((o) => o.action === "added");
  const review = outcomes.filter((o) => o.action === "review");
  if ((!added.length && !review.length) || !process.env.RESEND_API_KEY) return;
  const row = (o: Outcome) => `<li>${esc(o.name)}<br>${esc(o.email)}${o.reason ? `<br><span style="color:#777">${esc(o.reason)}</span>` : ""}</li>`;
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.7">
    ${added.length ? `<p><b>✅ נוספו לבומרנג (${added.length}):</b></p><ul>${added.map(row).join("")}</ul>
    <p>מייל הפתיחה עם שני המדריכים יוצא אליהן אוטומטית.</p>` : ""}
    ${review.length ? `<p><b>❓ צריך את העין שלך (${review.length}):</b></p><ul>${review.map(row).join("")}</ul>
    <p>המיילים שלהן מסומנים בג'ימייל בתווית "${LABEL_REVIEW}".</p>` : ""}
  </div>`;
  await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: "אתר מצב צבירה <noreply@matzavtzvira.co.il>",
    to: BUSINESS_EMAIL,
    subject: `בומרנג מהמייל: ${added.length} נוספו${review.length ? `, ${review.length} לבדיקה` : ""}`,
    html,
  });
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const intakeSecret = process.env.VIP_INTAKE_SECRET;
  const byCron = cronSecret && req.headers.get("authorization") === `Bearer ${cronSecret}`;
  const byIntake = intakeSecret && req.headers.get("x-intake-secret") === intakeSecret;
  if (!byCron && !byIntake) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dry = new URL(req.url).searchParams.get("dry") === "1";
  if (israelNow().getDay() === 6 && !dry) return NextResponse.json({ skipped: "shabbat" });

  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  if (!pass) return NextResponse.json({ error: "GMAIL_APP_PASSWORD is not set" }, { status: 500 });

  const client = new ImapFlow({
    host: "imap.gmail.com", port: 993, secure: true,
    auth: { user: BUSINESS_EMAIL, pass }, logger: false,
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 30000,
  });
  client.on("error", (e) => console.error("[boomerang-mail] imap error", e));

  try {
    await client.connect();
    const found = await findRequests(client);
    if (!found.length) return NextResponse.json({ dry, found: 0 });

    const boom = await allSubs(BOOMERANG_LIST);
    const status = new Map(boom.map((s) => [(s.EMAIL || "").trim().toLowerCase(), String(s.STATUS)]));

    // One outcome per writer: several emails from the same woman count once.
    const outcomes: Outcome[] = [];
    const decided = new Map<string, Outcome["action"]>();
    for (const f of found) {
      const kind = classify(f);
      if (kind === "ignore") continue;
      const prev = decided.get(f.email);
      if (prev) { outcomes.push({ ...f, action: prev === "review" ? "review" : "already" }); continue; }
      let o: Outcome;
      const st = status.get(f.email);
      if (st === "1") o = { ...f, action: "already" };
      else if (st !== undefined) o = { ...f, action: "review", reason: "הסירה את עצמה מבומרנג בעבר" };
      else if (kind === "review") o = { ...f, action: "review", reason: "כתבה מייל ארוך, לא ברור שביקשה את המדריך" };
      else o = { ...f, action: "added" };
      if (o.action === "added" && !dry) {
        const ok = await subscribe(o.name, o.email);
        if (!ok) o = { ...o, action: "review", reason: "רב-מסר לא קלט - להוסיף ידנית" };
      }
      decided.set(f.email, o.action);
      outcomes.push(o);
    }

    if (!dry) {
      await labelMessages(client, outcomes);
      await report(outcomes.filter((o, i, a) => a.findIndex((x) => x.email === o.email) === i));
    }
    const brief = (o: Outcome) => ({ email: o.email, name: o.name, subject: o.subject, date: o.date, action: o.action, reason: o.reason, head: dry ? o.head.slice(0, 160) : undefined });
    return NextResponse.json({ dry, found: found.length, outcomes: outcomes.map(brief) });
  } catch (e) {
    console.error("[boomerang-mail] failed:", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  } finally {
    await client.logout().catch(() => client.close());
  }
}
