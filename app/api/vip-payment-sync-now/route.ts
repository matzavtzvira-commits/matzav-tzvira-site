import { NextResponse } from "next/server";
import { isShabbatWindow, runPaymentSync } from "@/lib/vip/payment-sync";

// Called by /vip/thankyou right after a ליווי payment, so the client gets the
// onboarding form immediately instead of waiting for the next morning's cron.
// (The Cardcom -> Wishlist webhook stopped firing, and never fired for
// installment payments.)
//
// Public on purpose (the thank-you page has no secret). Safe because it only
// reads real, successful Cardcom transactions and the dashboard sync is
// idempotent - calling it again does nothing new. It never returns personal
// details, and a simple per-instance brake stops it from hammering Cardcom.
// Skips Shabbat: the next run outside the window catches up.

let lastRunAt = 0;
let running: Promise<unknown> | null = null;
const MIN_GAP_MS = 10_000;

export async function POST() {
  if (isShabbatWindow()) {
    return NextResponse.json({ ok: true, synced: 0, skipped: "shabbat" });
  }
  if (running || Date.now() - lastRunAt < MIN_GAP_MS) {
    return NextResponse.json({ ok: true, synced: 0, throttled: true });
  }
  lastRunAt = Date.now();
  const job = runPaymentSync({ dry: false, daysBack: 1, trigger: "thankyou" });
  running = job;
  try {
    const out = await job;
    if (!out.ok) return NextResponse.json({ ok: false }, { status: out.status });
    const alreadyIn = out.results.some(r => r.action !== "created" && r.action !== "updated");
    return NextResponse.json({ ok: true, synced: out.newlySynced, found: out.livuyFound, alreadyIn });
  } finally {
    running = null;
  }
}
