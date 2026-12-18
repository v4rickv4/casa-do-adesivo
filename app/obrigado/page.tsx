import type { Metadata } from "next";
import { brandConfig } from "@/config/brand.config";
import { ThankYouView } from "@/components/form/ThankYouView";

export const metadata: Metadata = {
  title: `${brandConfig.confirmation.title} | ${brandConfig.brandName}`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function ThankYouPage() {
  return <ThankYouView />;
}
