import { NextRequest, NextResponse } from "next/server";
import { runDelivery } from "@/lib/cbb/delivery";

// Safety net for "קלוד בנעלי בית" (daily + Motzaei Shabbat): emails buyers who closed the
// window before the thank-you page. Looks back 72h; buyers who already got the email are
// recognised from Resend's sent list, so nobody is emailed twice.
// ?dry=1 lists what it would send (ids + dates only).
export async function GET(req: NextRequest) {
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const cronSecret = process.env.CRON_SECRET;
  const intakeSecret = process.env.VIP_INTAKE_SECRET;
  const byCron = cronSecret && req.headers.get("authorization") === `Bearer ${cronSecret}`;
  const byIntake = intakeSecret && req.headers.get("x-intake-secret") === intakeSecret;
  if (!byCron && !byIntake) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const hours = 72;
    const out = await runDelivery({ hours, dry });
    return NextResponse.json({ hours, ...out });
  } catch (e) {
    console.error("[cbb] cron failed", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
