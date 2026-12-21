import { NextResponse } from "next/server";
import { runDelivery } from "@/lib/cbb/delivery";

// Called by /claude-banaalei-bayit/thankyou right after payment. Public on purpose:
// it only reads real successful Cardcom transactions of this product and emails the
// buyer's own card email; Resend idempotency keys stop duplicates. Never returns
// personal details. A per-instance brake stops it from hammering Cardcom.
let lastRunAt = 0;
let running: Promise<unknown> | null = null;
const MIN_GAP_MS = 10_000;

export async function POST() {
  if (running || Date.now() - lastRunAt < MIN_GAP_MS) return NextResponse.json({ ok: true, sent: 0, throttled: true });
  lastRunAt = Date.now();
  const job = runDelivery({ hours: 3, dry: false });
  running = job;
  try {
    const out = await job;
    return NextResponse.json({ ok: out.ok, skipped: out.skipped });
  } catch (e) {
    console.error("[cbb] deliver-now failed", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  } finally {
    running = null;
  }
}
