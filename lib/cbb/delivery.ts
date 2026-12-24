// "קלוד בנעלי בית" - delivery after payment.
//
// Flow: Cardcom success page -> /claude-banaalei-bayit/thankyou -> POST /api/cbb-deliver-now
// (+ a daily cron as a safety net). Both pull recent successful Cardcom transactions,
// keep only this product (Cardcom custom field 24 = the item name), and email each buyer
// a personal, signed download link. Same transaction = same email payload + same
// idempotency key, so Resend never sends it twice within 24h.
//
// The repo is public, so the product ZIP is stored encrypted (lib/cbb/package-data.ts)
// and only /api/cbb-download, with a valid signed link, decrypts and serves it.
// Key material: VIP_INTAKE_SECRET (already set on Vercel), domain-separated below.
import { createCipheriv, createDecipheriv, createHmac, timingSafeEqual } from "node:crypto";
import { BUSINESS_EMAIL } from "@/lib/vip/config";
import { createResend, sendMail } from "@/lib/vip/mail";

const CARDCOM_LIST = "https://secure.cardcom.solutions/api/v11/Transactions/ListTransactions";
const SITE = "https://matzavtzvira.co.il";
export const CBB_SUPPORT_EMAIL = "matzavtzvira@gmail.com";
const FROM = "קלוד בנעלי בית <noreply@matzavtzvira.co.il>";
const LINK_TTL_DAYS = 90;
/** Cardcom custom field 24 holds the item name of the payment page. */
const PRODUCT_NAME_RE = /קלאוד|קלוד|claude/i;

// ---------- secrets ----------
function secret(): string {
  const s = process.env.VIP_INTAKE_SECRET;
  if (!s) throw new Error("VIP_INTAKE_SECRET missing");
  return s;
}
function derive(label: string): Buffer {
  return createHmac("sha256", secret()).update(label, "utf8").digest();
}

// ---------- signed download link ----------
function b64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Buffer {
  const n = s.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(n + "=".repeat((4 - (n.length % 4)) % 4), "base64");
}

export interface CbbToken { e: string; i: string; x: number } // email, transaction id, expiry (epoch sec)

export function signCbbToken(p: CbbToken): string {
  const body = b64url(Buffer.from(JSON.stringify(p), "utf8"));
  const sig = createHmac("sha256", derive("cbb-link-v1")).update(body, "utf8").digest();
  return `${body}.${b64url(sig)}`;
}

export function verifyCbbToken(token: string | null | undefined): { ok: true; p: CbbToken } | { ok: false; reason: "invalid" | "expired" } {
  try {
    const [body, sig] = String(token || "").split(".");
    if (!body || !sig) return { ok: false, reason: "invalid" };
    const want = createHmac("sha256", derive("cbb-link-v1")).update(body, "utf8").digest();
    const got = fromB64url(sig);
    if (got.length !== want.length || !timingSafeEqual(got, want)) return { ok: false, reason: "invalid" };
    const p = JSON.parse(fromB64url(body).toString("utf8")) as CbbToken;
    if (!p || typeof p.x !== "number") return { ok: false, reason: "invalid" };
    // מ-23.12.2026 הקישור קבוע (אזור אישי). x נשאר בטוקן רק בשביל תאימות לקישורים שכבר נשלחו.
    return { ok: true, p };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}

// ---------- encrypted package ----------
export interface EncryptedPackage { version: string; fileName: string; iv: string; tag: string; data: string }

export function encryptPackage(zip: Buffer, version: string, fileName: string): EncryptedPackage {
  const iv = Buffer.from(createHmac("sha256", "iv").update(zip).digest().subarray(0, 12));
  const c = createCipheriv("aes-256-gcm", derive("cbb-package-v1"), iv);
  const data = Buffer.concat([c.update(zip), c.final()]);
  return { version, fileName, iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") };
}

export function decryptPackage(pkg: EncryptedPackage): Buffer {
  const d = createDecipheriv("aes-256-gcm", derive("cbb-package-v1"), Buffer.from(pkg.iv, "base64"));
  d.setAuthTag(Buffer.from(pkg.tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(pkg.data, "base64")), d.final()]);
}

// ---------- time (Cardcom CreateDate is Israel wall-clock, no zone) ----------
function israelWallClock(d: Date): string {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => p.find(x => x.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}:${g("second")}`;
}
function ddmmyyyy(d: Date): string {
  const s = israelWallClock(d);
  return s.slice(8, 10) + s.slice(5, 7) + s.slice(0, 4);
}
/** Israel's UTC offset ("+02:00" / "+03:00") at a given moment. */
function israelOffset(d: Date): string {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", timeZoneName: "longOffset" }).formatToParts(d);
  const v = p.find(x => x.type === "timeZoneName")?.value || "GMT+02:00"; // "GMT+02:00"
  return v.replace("GMT", "") || "+02:00";
}
/** Israel wall-clock "YYYY-MM-DDTHH:mm:ss" -> epoch ms. */
function wallClockToMs(s: string): number {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s)) return NaN; // unknown format -> caller skips + logs
  const guess = Date.parse(s + "+02:00");
  if (Number.isNaN(guess)) return NaN;
  return Date.parse(s + israelOffset(new Date(guess)));
}

// ---------- Cardcom ----------
interface Tx {
  TranzactionId?: number; Amount?: number; IsRefund?: boolean; ResponseCode?: number;
  CardOwnerName?: string; CardOwnerEmail?: string; CardOwnerPhone?: string;
  CreateDate?: string; CustomFields?: Array<{ Id: number; Value: string }>;
}

export interface Purchase { id: string; name: string; email: string; phone: string | null; amount: number; createDate: string }

async function listPurchases(daysBack: number): Promise<Purchase[]> {
  const TerminalNumber = Number(process.env.CARDCOM_TERMINAL);
  const ApiName = process.env.CARDCOM_USERNAME;
  const ApiPassword = process.env.CARDCOM_PASSWORD;
  if (!TerminalNumber || !ApiName) throw new Error("Cardcom not configured");
  const now = new Date();
  const from = new Date(now.getTime() - daysBack * 86400_000);
  const txs: Tx[] = [];
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(CARDCOM_LIST, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ TerminalNumber, ApiName, ApiPassword, FromDate: ddmmyyyy(from), ToDate: ddmmyyyy(now), Page: page, Page_size: 100 }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || (data.ResponseCode != null && data.ResponseCode !== 0)) {
      throw new Error(`Cardcom list failed: HTTP ${res.status} code ${data?.ResponseCode ?? "?"}`);
    }
    const batch: Tx[] = data.Tranzactions || [];
    txs.push(...batch);
    if (batch.length < 100) break;
  }
  const out: Purchase[] = [];
  const seen = new Set<string>();
  for (const t of txs) {
    if (t.IsRefund) continue;
    if (t.ResponseCode != null && t.ResponseCode !== 0) continue;
    const item = (t.CustomFields || []).find(f => f.Id === 24)?.Value || "";
    if (!PRODUCT_NAME_RE.test(item) || /סדנ/.test(item)) continue; // not a future "סדנת קלאוד" page
    const email = (t.CardOwnerEmail || "").trim().toLowerCase();
    if (!email || !email.includes("@")) continue;
    const id = String(t.TranzactionId ?? `${email}|${t.CreateDate}`);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id, email,
      name: (t.CardOwnerName || "").trim(),
      phone: (t.CardOwnerPhone || "").trim() || null,
      amount: Number(t.Amount) || 0,
      createDate: t.CreateDate || "",
    });
  }
  return out;
}

// ---------- Shabbat ----------
/** Friday 15:00 to Saturday 21:00, Israel time (same window as the VIP sync). */
export function isShabbatWindow(now: Date = new Date()): boolean {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(now);
  const day = p.find(x => x.type === "weekday")!.value;
  const hour = Number(p.find(x => x.type === "hour")!.value);
  return (day === "Fri" && hour >= 15) || (day === "Sat" && hour < 21);
}

// ---------- email ----------
function firstName(full: string): string {
  const f = full.split(/\s+/)[0] || "";
  return /^[֐-׿A-Za-z'"-]{2,20}$/.test(f) ? f : "";
}
function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

export function downloadPageUrl(p: Purchase): string {
  const x = Math.floor(wallClockToMs(p.createDate || israelWallClock(new Date())) / 1000) + LINK_TTL_DAYS * 86400;
  return `${SITE}/claude-banaalei-bayit/download?t=${signCbbToken({ e: p.email, i: p.id, x })}`;
}

export const DELIVERY_SUBJECT = "העובד החדש שלך מחכה להורדה";

export function buildDeliveryEmail(p: Purchase): { subject: string; html: string; text: string } {
  const url = downloadPageUrl(p);
  const hi = firstName(p.name);
  const subject = DELIVERY_SUBJECT;
  const P = (t: string) => `<p style="margin:0 0 26px">${t}</p>`;
  const html = `<!DOCTYPE html><html lang="he" dir="rtl"><body style="margin:0;background:#f4f6fb">
<div style="max-width:560px;margin:0 auto;padding:32px 22px;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.7;color:#1b2333;direction:rtl;text-align:right">
${P(hi ? `${esc(hi)}, מזל טוב!` : "מזל טוב!")}
${P("קלוד בנעלי בית שלך<br>מוכן להורדה.<br>באזור האישי שלך מחכים הקובץ,<br>כל הכלים ואיך מבקשים מכל אחד.")}
<div style="text-align:center;margin:8px 0 34px">
<a href="${url}" style="display:inline-block;background:#d97757;color:#fff;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 34px;border-radius:40px">לאזור האישי שלך</a>
</div>
<h3 style="margin:40px 0 14px;font-size:19px;color:#0b1a3a">מה עושים עכשיו? 3 צעדים</h3>
${P("1. נכנסים לאזור האישי<br>ומורידים את הקובץ.")}
${P("2. מחלצים את הקובץ<br>ולוחצים פעמיים על<br>״התקנה-בלחיצה״.")}
${P("3. מאשרים כמה חלונות קטנים,<br>וההתקנה עושה את השאר.")}
${P("באזור האישי מחכים לך<br>כל השלבים, עם הסבר<br>על כל חלון שיקפוץ.")}
<h3 style="margin:40px 0 14px;font-size:19px;color:#0b1a3a">לפני שמתחילים</h3>
${P("כדי לעבוד איתו צריך<br>מנוי Claude Pro.<br>אם עוד אין לך, פותחים אותו כאן:")}
<div style="text-align:center;margin:0 0 30px"><a href="https://claude.com/pricing" style="display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;font-weight:bold;font-size:16px;padding:12px 28px;border-radius:40px">לפתיחת מנוי לקלוד</a></div>
<h3 style="margin:40px 0 14px;font-size:19px;color:#0b1a3a">הקישור הזה רק שלך</h3>
${P("הוא נוצר במיוחד בשבילך,<br>ומיועד לשימוש שלך בלבד.<br>בבקשה לא להעביר אותו הלאה.")}
${P("הוא קבוע, אז כדאי לשמור את המייל הזה.<br>בכל עדכון, הגרסה החדשה<br>תחכה לך שם.")}
${P(`יש סינון באינטרנט?<br>באזור האישי יש רשימה קצרה<br>לשלוח לספק הסינון לפני ההתקנה.`)}
${P(`נתקעת? כתבי לי:<br><a href="mailto:${CBB_SUPPORT_EMAIL}" style="color:#1d4ed8">${CBB_SUPPORT_EMAIL}</a>`)}
${P("שיהיה בהצלחה,<br>קלוד בנעלי בית")}
<p style="margin:40px 0 8px;font-size:13px;color:#6b7280">המוצר מיועד לשימוש אישי של הקונה בלבד. אין להעביר, למכור או לשתף את הקובץ או את הקישור.</p>
<p style="margin:0;font-size:13px;color:#6b7280">Claude ו-Claude Code הם סימנים מסחריים של Anthropic. המוצר אינו קשור ל-Anthropic.</p>
</div></body></html>`;
  const text = [
    hi ? `${hi}, מזל טוב!` : "מזל טוב!",
    "", "קלוד בנעלי בית שלך מוכן להורדה.",
    "", `לאזור האישי שלך: ${url}`,
    "", "מה עושים עכשיו? 3 צעדים",
    "1. נכנסים לאזור האישי ומורידים את הקובץ.",
    "2. מחלצים את הקובץ ולוחצים פעמיים על ״התקנה-בלחיצה״.",
    "3. מאשרים כמה חלונות קטנים, וההתקנה עושה את השאר.",
    "", "כדי לעבוד איתו צריך מנוי Claude Pro. אם עוד אין לך, פותחים אותו כאן: https://claude.com/pricing",
    "", "הקישור הזה רק שלך. הוא נוצר במיוחד בשבילך ומיועד לשימוש שלך בלבד. בבקשה לא להעביר אותו הלאה.",
    "הוא קבוע, אז כדאי לשמור את המייל הזה. בכל עדכון, הגרסה החדשה תחכה לך שם.",
    "", "יש סינון באינטרנט? באזור האישי יש רשימה קצרה לשלוח לספק הסינון לפני ההתקנה.",
    "", `נתקעת? כתבי לי: ${CBB_SUPPORT_EMAIL}`,
    "", "שיהיה בהצלחה,", "קלוד בנעלי בית",
    "", "המוצר מיועד לשימוש אישי של הקונה בלבד. אין להעביר, למכור או לשתף את הקובץ או את הקישור.",
  ].join("\n");
  return { subject, html, text };
}

// ---------- "already delivered?" (Resend's own sent list is the record) ----------
/** Resend created_at "2026-12-21 16:19:34.873000+00" -> epoch ms. */
function resendTime(v: string): number {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(\.\d+)?([+-]\d{2})(:?\d{2})?$/.exec(v || "");
  if (!m) return Date.parse(v);
  const frac = (m[3] || "").slice(0, 4); // ".873"
  return Date.parse(`${m[1]}T${m[2]}${frac}${m[4]}:${(m[5] || "00").replace(":", "")}`);
}

/**
 * Delivery emails sent since `sinceMs` (recipient + time), or null when the list can't be read.
 * Lets the windows be wide (days) without ever emailing a buyer twice.
 */
export async function deliveredSince(resend: ReturnType<typeof createResend>, sinceMs: number): Promise<Array<{ to: string; at: number }> | null> {
  const out: Array<{ to: string; at: number }> = [];
  let after: string | undefined;
  for (let page = 0; page < 30; page++) {
    const res = await resend.emails.list(after ? { limit: 100, after } : { limit: 100 });
    if (res.error || !res.data) { console.error("[cbb] resend list failed", res.error); return null; }
    let older = false;
    for (const e of res.data.data) {
      const at = resendTime(e.created_at);
      if (at < sinceMs) { older = true; continue; }
      if (e.subject === DELIVERY_SUBJECT) for (const to of e.to || []) out.push({ to: to.toLowerCase(), at });
    }
    if (older || !res.data.has_more || res.data.data.length === 0) break;
    after = res.data.data[res.data.data.length - 1].id;
  }
  return out;
}

// ---------- run ----------
export interface DeliveryOutcome { ok: boolean; found: number; sent: number; already: number; failed: number; skipped?: "shabbat" }

/**
 * Emails every purchase of the last `hours` hours that has not received its delivery email yet.
 * Thank-you trigger: 3h. Daily cron + Motzaei Shabbat run: 72h (covers Shabbat and any missed run).
 */
export async function runDelivery(opts: { hours: number; dry: boolean }): Promise<DeliveryOutcome & { preview?: Array<{ id: string; createDate: string; delivered: boolean | null }> }> {
  if (!opts.dry && isShabbatWindow()) return { ok: true, found: 0, sent: 0, already: 0, failed: 0, skipped: "shabbat" };
  const sinceMs = Date.now() - opts.hours * 3600_000;
  const all = await listPurchases(Math.ceil(opts.hours / 24) + 1);
  const purchases: Array<Purchase & { ms: number }> = [];
  for (const p of all) {
    const ms = wallClockToMs(p.createDate);
    if (Number.isNaN(ms)) { console.error("[cbb] skipping purchase with unknown date format", p.id, p.createDate); continue; }
    if (ms >= sinceMs) purchases.push({ ...p, ms });
  }

  const resend = createResend();
  const delivered = purchases.length ? await deliveredSince(resend, sinceMs - 3600_000) : [];
  // Sent at most 10 minutes before the purchase time counts (clock skew); a later purchase by the same buyer gets its own email.
  const isDelivered = (p: Purchase & { ms: number }) =>
    delivered === null ? null : delivered.some(d => d.to === p.email && d.at >= p.ms - 600_000);

  if (opts.dry) {
    return { ok: true, found: purchases.length, sent: 0, already: 0, failed: 0, preview: purchases.map(p => ({ id: p.id, createDate: p.createDate, delivered: isDelivered(p) })) };
  }

  let sent = 0, already = 0, failed = 0;
  for (const p of purchases) {
    const d = isDelivered(p);
    if (d === true) { already++; continue; }
    // Can't read the sent list: only Resend's 24h idempotency key protects us, so don't touch older purchases.
    if (d === null && Date.now() - p.ms > 23 * 3600_000) { failed++; console.error("[cbb] sent list unavailable; not resending old purchase", p.id); continue; }
    const m = buildDeliveryEmail(p);
    const r = await sendMail(resend, { from: FROM, to: p.email, replyTo: CBB_SUPPORT_EMAIL, subject: m.subject, html: m.html, text: m.text }, "cbb-delivery", `cbb-delivery/${p.id}`);
    if (!r.ok) { failed++; continue; }
    if (r.duplicate) { already++; continue; }
    sent++;
    await sendMail(resend, {
      from: FROM, to: BUSINESS_EMAIL,
      subject: `מכירה חדשה: קלוד בנעלי בית (${p.amount} ש"ח)`,
      text: `קנתה עכשיו: ${p.name || "(בלי שם)"}\nמייל: ${p.email}\nטלפון: ${p.phone || "-"}\nתאריך: ${p.createDate}\n\nקישור ההורדה נשלח אליה אוטומטית.`,
    }, "cbb-notify", `cbb-notify/${p.id}`);
  }
  return { ok: failed === 0, found: purchases.length, sent, already, failed };
}
