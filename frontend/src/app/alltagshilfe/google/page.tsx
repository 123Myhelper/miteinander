import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GoogleOnboarding from "./GoogleOnboarding";

export const metadata: Metadata = {
  title: "Google-Anmeldung",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function GoogleOnboardingPage() {
  if (process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED !== "true") notFound();
  return <GoogleOnboarding />;
}
