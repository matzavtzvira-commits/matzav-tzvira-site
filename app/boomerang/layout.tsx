import type { Metadata } from "next";

// דף נחיתה לקהילת בומרנג (מורות) - תנועה מהטיפ השבועי בלבד, לא לחיפוש אורגני.
export const metadata: Metadata = {
  title: "שלושה מדריכים במתנה: החזר מס, הר הכסף וחיסכון לכל ילד | לקהילת בומרנג | מצב צבירה",
  description: "שלושה מדריכים קצרים של רבקי: איך בודקות אם מגיע לך החזר מס, איך מוצאות כסף ששכחת בהר הכסף, ואיפה יושב הכסף של הילדים - בתנור או במקרר.",
  robots: { index: false, follow: true },
};

export default function BoomerangLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
