import type { Metadata } from "next";
import ThankYouClient from "./ThankYouClient";

export const metadata: Metadata = {
  title: "תודה! | קלוד בנעלי בית",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ThankYouClient />;
}
