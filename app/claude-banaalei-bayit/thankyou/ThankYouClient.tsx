"use client";
import { useEffect, useState } from "react";
import { usePostHog } from "posthog-js/react";
import { box, card, h1, muted, p, wrap } from "../download/ui";

const SUPPORT = "matzavtzvira@gmail.com";

export default function ThankYouClient() {
  const posthog = usePostHog();
  const [shabbat, setShabbat] = useState(false);

  useEffect(() => {
    posthog?.capture("purchase", { product: "קלוד בנעלי בית" });
  }, [posthog]);

  // Send the download email right away. Cardcom may need a few seconds to list
  // the new transaction, so retry a couple of times. The daily cron is the safety net.
  useEffect(() => {
    let cancelled = false;
    const delays = [0, 15000, 45000];
    (async () => {
      for (const d of delays) {
        if (d) await new Promise(r => setTimeout(r, d));
        if (cancelled) return;
        try {
          const res = await fetch("/api/cbb-deliver-now", { method: "POST" });
          const data = await res.json();
          // Keep trying all three times: her transaction may not be listed yet, and repeats never
          // email her twice (the server checks who already got it).
          if (data?.skipped === "shabbat") { setShabbat(true); return; }
        } catch {
          // ignore - the daily cron catches up
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <main style={wrap}>
      <div style={card}>
        <div style={{ fontSize: 54, marginBottom: 8 }}>🎉</div>
        <h1 style={h1}>מזל טוב!</h1>
        <p style={p}>העובד החדש שלך בדרך אלייך.</p>
        <div style={box}>
          {shabbat ? (
            <p style={{ ...p, margin: 0 }}>המייל עם קישור ההורדה<br />יישלח אלייך במוצאי שבת.</p>
          ) : (
            <p style={{ ...p, margin: 0 }}>בדקות הקרובות יגיע אלייך מייל<br />עם קישור אישי להורדה<br />וכל השלבים להתקנה.</p>
          )}
        </div>
        <p style={muted}>לא הגיע תוך רבע שעה?<br />בדקי בתיקיית ״קידומי מכירות״ או ״ספאם״.</p>
        <p style={muted}>עדיין לא? כתבי לי ואשלח ידנית:<br /><a href={`mailto:${SUPPORT}`} style={{ color: "#f0a27f" }}>{SUPPORT}</a></p>
      </div>
    </main>
  );
}
