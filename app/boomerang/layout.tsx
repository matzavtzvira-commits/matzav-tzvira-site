import type { Metadata } from "next";

// דף נחיתה לקהילת בומרנג (מורות) - תנועה מהטיפ השבועי בלבד, לא לחיפוש אורגני.
export const metadata: Metadata = {
  title: "שני מדריכים במתנה: הר הכסף וחיסכון לכל ילד | לקהילת בומרנג | מצב צבירה",
  description: "שני מדריכים קצרים של רבקי: איך מוצאות כסף ששכחת בהר הכסף, ואיפה יושב הכסף של הילדים - בתנור או במקרר.",
  robots: { index: false, follow: true },
};

export default function BoomerangLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
