import type { Metadata } from "next";
import { Heebo, Poppins } from "next/font/google";

// הגופן של הלוגו (claude דק + code מודגש), כמו בלוגו של Office Brain.
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "600"],
  variable: "--font-poppins",
  display: "swap",
});

// הגופן העברי של Office Brain (Heebo דק), ל"בנעלי בית" שבתוך הריבוע.
const heeboLight = Heebo({
  subsets: ["hebrew"],
  weight: ["300", "500"],
  variable: "--font-heebo-light",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://matzavtzvira.co.il"),
  title: "קלוד בנעלי בית | Claude Code מותקן ומוכן, בעברית",
  description:
    "העובד הכי חרוץ שיש, על המחשב שלך, בלחיצה אחת. Claude Code מותקן עם 15 כלים מוכנים בעברית - בלי סדנה, בלי שיעורים ובלי התקנות מסובכות.",
  openGraph: {
    title: "קלוד בנעלי בית",
    description: "העובד הכי חרוץ שיש. על המחשב שלך. בלחיצה אחת.",
    images: ["/claude-banaalei-bayit/og.jpg"],
    locale: "he_IL",
    type: "website",
  },
};

export default function ClaudeBanaaleiBayitLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${poppins.variable} ${heeboLight.variable}`}>{children}</div>;
}
