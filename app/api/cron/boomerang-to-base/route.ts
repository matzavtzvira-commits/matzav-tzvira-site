import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

// Daily (see vercel.json): moves Boomerang sign-ups into the base list once they are
// at least DELAY_DAYS old, so they get the base welcome sequence and the Monday/Thursday
// emails without two emails on their first day. Never on Shabbat (Israel time).
// Only active Boomerang subscribers (STATUS 1). Anyone already in the base list in any
// status is skipped, so a woman who unsubscribed from the base is never re-added.
// ?dry=1 returns who would be added, without adding.
export const maxDuration = 60;

const BOOMERANG_LIST = "1518049";
const BASE_LIST = "1429049";
const DELAY_DAYS = 3;

type Sub = { NAME?: string; EMAIL?: string; STATUS?: number | string; JOIN_DATE?: string };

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

// JOIN_DATE is Israel local time ("2026-12-10 22:53:06"). Days since then, measured in Israel time.
function israelNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }));
}
function daysSince(joinDate: string, now: Date) {
  const d = new Date(joinDate.replace(" ", "T"));
  return (now.getTime() - d.getTime()) / 86400000;
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const intakeSecret = process.env.VIP_INTAKE_SECRET;
  const byCron = cronSecret && req.headers.get("authorization") === `Bearer ${cronSecret}`;
  const byIntake = intakeSecret && req.headers.get("x-intake-secret") === intakeSecret;
  if (!byCron && !byIntake) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const now = israelNow();
  if (now.getDay() === 6 && !dry) return NextResponse.json({ skipped: "shabbat" });

  let boom: Sub[], base: Sub[];
  try {
    [boom, base] = await Promise.all([allSubs(BOOMERANG_LIST), allSubs(BASE_LIST)]);
  } catch (e) {
    console.error("boomerang-to-base fetch failed:", e);
    return NextResponse.json({ error: "fetch failed" }, { status: 500 });
  }

  const inBase = new Set(base.map((s) => (s.EMAIL || "").trim().toLowerCase()).filter(Boolean));
  const toAdd = boom
    .filter((s) => String(s.STATUS) === "1" && s.EMAIL && s.JOIN_DATE)
    .filter((s) => !inBase.has(s.EMAIL!.trim().toLowerCase()))
    .filter((s) => daysSince(s.JOIN_DATE!, now) >= DELAY_DAYS)
    .map((s) => ({ NAME: s.NAME || "", EMAIL: s.EMAIL!.trim().toLowerCase() }));

  const waiting = boom.filter((s) => String(s.STATUS) === "1" && s.EMAIL && !inBase.has(s.EMAIL.trim().toLowerCase())).length - toAdd.length;

  if (dry || toAdd.length === 0) {
    return NextResponse.json({ dry, boomerang: boom.length, toAdd: toAdd.length, waitingForDelay: waiting, emails: dry ? toAdd.map((s) => s.EMAIL) : undefined });
  }

  const res = await fetch(`https://api.responder.co.il/main/lists/${BASE_LIST}/subscribers`, {
    method: "POST",
    headers: { Authorization: rmAuth(), "Content-Type": "application/x-www-form-urlencoded; charset=utf-8" },
    body: new URLSearchParams({ subscribers: JSON.stringify(toAdd) }).toString(),
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("boomerang-to-base add failed:", res.status, text.slice(0, 300));
    return NextResponse.json({ error: "add failed", status: res.status }, { status: 500 });
  }
  let result: { SUBSCRIBERS_CREATED?: string[]; EMAILS_EXISTING?: string[]; EMAILS_BANNED?: string[]; EMAILS_INVALID?: string[]; ERRORS?: unknown[] } = {};
  try { result = JSON.parse(text); } catch { /* keep empty */ }
  console.log("boomerang-to-base:", JSON.stringify({ created: result.SUBSCRIBERS_CREATED?.length || 0, existing: result.EMAILS_EXISTING, banned: result.EMAILS_BANNED, invalid: result.EMAILS_INVALID, errors: result.ERRORS }));
  return NextResponse.json({
    added: result.SUBSCRIBERS_CREATED?.length || 0,
    existing: result.EMAILS_EXISTING?.length || 0,
    banned: result.EMAILS_BANNED?.length || 0,
    invalid: result.EMAILS_INVALID?.length || 0,
    waitingForDelay: waiting,
  });
}
