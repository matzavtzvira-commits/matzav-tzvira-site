import type { Metadata } from "next";

// רשימת המתנה לסדנת קלוד - תנועה מהמייל בלבד, לא לחיפוש אורגני.
export const metadata: Metadata = {
  title: "סדנת קלוד - רשימת המתנה | מצב צבירה",
  description: "העובדת הנוספת שלך: סדנה מעשית לעבודה עם קלוד. השאירי פרטים ואעדכן אותך כשזה נפתח.",
  robots: { index: false, follow: true },
};

export default function SadnaClaudeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
