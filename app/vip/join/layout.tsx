import type { Metadata } from "next";

// Direct-purchase page for ליווי VIP (linked from emails to warm leads).
export const metadata: Metadata = {
  title: "הצטרפות לליווי VIP | מצב צבירה",
  robots: { index: false, follow: false },
};

export default function VipJoinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
