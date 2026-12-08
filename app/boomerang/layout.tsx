import type { Metadata } from "next";

// דף נחיתה לקהילת בומרנג (מורות) - תנועה מהטיפ השבועי בלבד, לא לחיפוש אורגני.
export const metadata: Metadata = {
  title: "מדריך חיסכון לכל ילד | לקהילת בומרנג | מצב צבירה",
  description: "המדריך הקצר של רבקי: איפה יושב הכסף של הילדים שלך - בתנור או במקרר, ואיך בודקות.",
  robots: { index: false, follow: true },
};

export default function BoomerangLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
