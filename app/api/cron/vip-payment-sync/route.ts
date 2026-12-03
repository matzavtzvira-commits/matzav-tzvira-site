import { NextRequest, NextResponse } from "next/server";
import { isShabbatWindow, runPaymentSync } from "@/lib/vip/payment-sync";

// Daily reconciliation (safety net, 14-day lookback): pulls ליווי VIP payments
// straight from Cardcom and syncs them into the dashboard + sends the onboarding
// form. The main path is now the thank-you page trigger (/api/vip-payment-sync-now);
// this catches anything it missed. Skips Shabbat - the next run catches up.
// Add ?dry=1 for a no-write preview.
export async function GET(req: NextRequest) {
  const dry = new URL(req.url).searchParams.get("dry") === "1";

  // Auth: Vercel Cron bearer OR the shared intake secret (for manual/dry runs).
  const cronSecret = process.env.CRON_SECRET;
  const intakeSecret = process.env.VIP_INTAKE_SECRET;
  const byCron = cronSecret && req.headers.get("authorization") === `Bearer ${cronSecret}`;
  const byIntake = intakeSecret && req.headers.get("x-intake-secret") === intakeSecret;
  if (!byCron && !byIntake) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!dry && isShabbatWindow()) {
    return NextResponse.json({ ok: true, skipped: "shabbat" });
  }

  const out = await runPaymentSync({ dry, daysBack: 14, trigger: "cron" });
  if (!out.ok) return NextResponse.json({ error: out.error }, { status: out.status });
  return NextResponse.json(out);
}
