import { Resend } from "resend";

// Shared ליווי VIP payment reconciliation: pulls ליווי payments straight from
// Cardcom and syncs them into the dashboard, then sends each new client the
// onboarding form. Used by:
//  - the daily cron (/api/cron/vip-payment-sync) - 14-day lookback safety net
//  - the thank-you page trigger (/api/vip-payment-sync-now) - right after payment
// It does NOT depend on the Wishlist Member webhook (which stopped firing).
// Idempotent on the dashboard side: an already-paid client is skipped.

const CARDCOM_LIST = "https://secure.cardcom.solutions/api/v11/Transactions/ListTransactions";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://matzavtzvira.co.il";
const SYNC_URL = process.env.VIP_CARDCOM_SYNC_URL || "https://tasks-dashboard-gamma.vercel.app/api/vip-cardcom-sync";

// ליווי is 1490 (direct page /vip/join, from 11.2026); legacy 790, or 590 with
// the 200 coupon; 1390 = ליווי VIP למאסטריות page; 1290 = special-price
// ליווי page (12.2026).
// (Course/digital = 297, legacy 597/1190 - excluded.)
const LIVUY_AMOUNTS = [1490, 790, 590, 1390, 1290];
const LIVUY_DEFAULT_AMOUNT = 1490;

// Test purchases are paid with the business's own Gmail inbox (matzav.tzvira@,
// m.atzavtzvira@, matzavtzvira+viptest@ ...). Gmail ignores dots and anything
// after "+", so all of these land in one inbox. Such a payment is never a real
// client: skip it so tests don't enter the dashboard or the closings count.
function isOwnInboxTest(email: string | null): boolean {
  if (!email) return false;
  const [local, domain] = email.toLowerCase().split("@");
  if (domain !== "gmail.com" && domain !== "googlemail.com") return false;
  return local.split("+")[0].replace(/\./g, "") === "matzavtzvira";
}

function ddmmyyyy(d: Date): string {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric",
  }).formatToParts(d);
  const g = (t: string) => p.find(x => x.type === t)!.value;
  return `${g("day")}${g("month")}${g("year")}`;
}

// Shabbat guard (Israel time): no emails to clients from Friday 15:00 until
// Saturday 21:00. Conservative window that covers candle lighting and havdalah
// all year round. Payments made inside the window are caught by the next run
// outside it (the daily cron looks back 14 days). Yom Tov is NOT covered.
export function isShabbatWindow(now: Date = new Date()): boolean {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem", weekday: "short", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const day = p.find(x => x.type === "weekday")!.value;
  const hour = Number(p.find(x => x.type === "hour")!.value);
  return (day === "Fri" && hour >= 15) || (day === "Sat" && hour < 21);
}

interface Tranzaction {
  Amount?: number; IsRefund?: boolean; ResponseCode?: number;
  CardOwnerName?: string; CardOwnerEmail?: string; CardOwnerPhone?: string;
  CreateDate?: string; CustomFields?: Array<{ Id: number; Value: string }>;
}

export interface SyncResultRow { name: string; email: string | null; phone: string | null; action: string }

export type PaymentSyncOutcome =
  | { ok: true; dry: boolean; range: { FromDate: string; ToDate: string }; cardcomTx: number; livuyFound: number; newlySynced: number; results: SyncResultRow[] }
  | { ok: false; status: number; error: string };

export async function runPaymentSync(opts: { dry: boolean; daysBack: number; trigger: "cron" | "thankyou" }): Promise<PaymentSyncOutcome> {
  const { dry, daysBack, trigger } = opts;
  const intakeSecret = process.env.VIP_INTAKE_SECRET;
  if (!intakeSecret) return { ok: false, status: 503, error: "Not configured" };

  const TerminalNumber = Number(process.env.CARDCOM_TERMINAL);
  const ApiName = process.env.CARDCOM_USERNAME;
  const ApiPassword = process.env.CARDCOM_PASSWORD;
  if (!TerminalNumber || !ApiName) return { ok: false, status: 503, error: "Cardcom not configured" };

  const now = new Date();
  const from = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
  const FromDate = ddmmyyyy(from);
  const ToDate = ddmmyyyy(now);

  // 1) Pull recent Cardcom transactions (paginate a few pages to be safe).
  const txs: Tranzaction[] = [];
  try {
    for (let page = 1; page <= 5; page++) {
      const res = await fetch(CARDCOM_LIST, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ TerminalNumber, ApiName, ApiPassword, FromDate, ToDate, Page: page, Page_size: 100 }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await res.json();
      const batch: Tranzaction[] = data.Tranzactions || [];
      txs.push(...batch);
      if (batch.length < 100) break;
    }
  } catch (e) {
    console.error("Cardcom list failed:", e);
    return { ok: false, status: 500, error: "cardcom fetch failed" };
  }

  // 2) Keep successful ליווי payments only; dedupe by email/phone.
  const seen = new Set<string>();
  const clients: Array<{ name: string; email: string | null; phone: string | null; amount: number; date: string }> = [];
  for (const t of txs) {
    if (t.IsRefund) continue;
    if (t.ResponseCode != null && t.ResponseCode !== 0) continue;
    const amount = Number(t.Amount);
    const isLivuy = LIVUY_AMOUNTS.includes(amount) ||
      (t.CustomFields || []).some(f => typeof f.Value === "string" && f.Value.includes("ליווי"));
    if (!isLivuy) continue;
    const email = (t.CardOwnerEmail || "").trim() || null;
    const phone = (t.CardOwnerPhone || "").trim() || null;
    if (!email && !phone) continue;
    if (isOwnInboxTest(email)) continue;
    const dedupeKey = (email || "") + "|" + (phone || "");
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    clients.push({
      name: (t.CardOwnerName || "").trim() || email || phone || "לקוחה",
      email, phone, amount: amount > 0 ? amount : LIVUY_DEFAULT_AMOUNT,
      date: t.CreateDate ? t.CreateDate.slice(0, 10) : "",
    });
  }

  // 3) Hand the batch to the dashboard (idempotent upsert).
  let syncResult: { newlySynced?: number; results?: SyncResultRow[] } = {};
  if (clients.length > 0) {
    try {
      const res = await fetch(SYNC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-intake-secret": intakeSecret },
        body: JSON.stringify({ clients, dryRun: dry }),
        signal: AbortSignal.timeout(15000),
      });
      syncResult = await res.json();
    } catch (e) {
      console.error("Dashboard sync failed:", e);
      return { ok: false, status: 500, error: "dashboard sync failed" };
    }
  }

  const newlySynced = (syncResult.results || []).filter(r => r.action === "created" || r.action === "updated");

  // 4) For each newly-synced client, send the onboarding form email.
  if (!dry) {
    for (const c of newlySynced) {
      if (!c.email) continue;
      try {
        await fetch(`${SITE_URL}/api/send-vip-onboarding`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: c.name, email: c.email, phone: c.phone || "" }),
          signal: AbortSignal.timeout(8000),
        });
      } catch (e) {
        console.error("Onboarding email failed for", c.email, e);
      }
    }
  }

  // 5) Tell רבקי whenever a new ליווי payment was taken in.
  if (!dry && newlySynced.length > 0) {
    const rows = newlySynced.map(c =>
      `<li style="margin:6px 0;">${c.name}${c.phone ? ` · ${c.phone}` : ""}</li>`).join("");
    const intro = trigger === "thankyou"
      ? "לקוחה שילמה עכשיו על הליווי. היא נקלטה לדשבורד וקיבלה את טופס ה-VIP:"
      : "התשלומים הבאים נקלטו בסנכרון היומי (לא נקלטו מיד אחרי התשלום). הם נכנסו לדשבורד ונשלח להן טופס ה-VIP:";
    const html = `
      <div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:28px;background:#F4F7FF;border-radius:16px;">
        <div style="background:#124AF0;border-radius:12px;padding:18px 22px;margin-bottom:20px;">
          <h2 style="color:#21F0B0;margin:0 0 4px;">✅ תשלום ליווי</h2>
          <p style="color:rgba(255,255,255,0.8);font-size:13px;margin:0;">${newlySynced.length} תשלומים נקלטו אוטומטית מ-Cardcom</p>
        </div>
        <p style="color:#292929;font-size:15px;">${intro}</p>
        <ul style="color:#060D3C;font-size:15px;padding-inline-start:20px;">${rows}</ul>
        <p style="color:#aaa;font-size:12px;margin-top:18px;text-align:center;">מצב צבירה · ${trigger === "thankyou" ? "קליטה מיידית מדף התודה" : "סנכרון יומי אוטומטי מ-Cardcom"}</p>
      </div>`;
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: "דשבורד מצב צבירה <noreply@matzavtzvira.co.il>",
        to: "matzavtzvira@gmail.com",
        subject: trigger === "thankyou"
          ? `💰 תשלום ליווי חדש - ${newlySynced.map(c => c.name).join(", ")}`
          : `✅ נקלטו ${newlySynced.length} תשלומי ליווי מ-Cardcom`,
        html,
      });
    } catch (e) {
      console.error("Sync alert email failed:", e);
    }
  }

  return {
    ok: true, dry, range: { FromDate, ToDate },
    cardcomTx: txs.length, livuyFound: clients.length,
    newlySynced: newlySynced.length,
    results: syncResult.results || [],
  };
}
