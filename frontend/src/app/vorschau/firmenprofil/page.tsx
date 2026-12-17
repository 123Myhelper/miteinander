import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import OrganisationProfile, { type OrganisationProfileData } from "@/components/organisation/OrganisationProfile";
import PreviewContactActions from "./PreviewContactActions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Firmenprofil – Vorschau",
  robots: { index: false, follow: false },
};

const sampleProfile: OrganisationProfileData = {
  name: "Seewinkel Pflege & Alltag",
  type: "Ambulanter Pflegedienst",
  city: "Friedrichshafen",
  description: "Wir kommen zu Ihnen nach Hause und sagen Ihnen vor dem Termin, wer Sie begleitet.",
  serviceArea: "Friedrichshafen, Tettnang und Meckenbeuren",
  logo: { source: "/firmenprofil-vorschau/logo.svg", alt: "" },
  cover: { source: "/firmenprofil-vorschau/titelbild.jpg", alt: "Zwei Frauen pflanzen gemeinsam Blumen" },
  officeHours: "Telefonisch erreichbar · Mo–Fr, 8–17 Uhr",
  services: [
    { name: "Alltagshilfe zu Hause", description: "Einkauf, Kochen und Unterstützung bei leichten Aufgaben im Haushalt." },
    { name: "Begleitung außer Haus", description: "Spaziergänge, Erledigungen und Begleitung zu Terminen." },
    { name: "Ambulante Pflege", description: "Der Dienst bespricht mit Ihnen, welche Pflegeleistungen für Sie möglich sind." },
  ],
  prices: [
    { service: "Alltagshilfe und Begleitung", price: "32 € / Std." },
    { service: "Ambulante Pflege", price: "Auf Anfrage" },
  ],
  pricingNote: "Der Pflegedienst klärt mögliche Anfahrtskosten und Kostenerstattung vor Ihrer Zusage.",
  reviews: [
    {
      id: "sample-1",
      displayName: "Monika K.",
      service: "Alltagshilfe",
      rating: 5,
      comment: "Die Begleitung zum Einkauf war zuverlässig. Wir wussten vorher, wer kommt.",
      confirmedVisit: true,
    },
    {
      id: "sample-2",
      displayName: "Thomas B.",
      service: "Begleitung",
      rating: 4.5,
      comment: "Der Rückruf kam am selben Tag und wir konnten alle Fragen in Ruhe besprechen.",
      confirmedVisit: true,
    },
  ],
};

export default function OrganisationProfilePreview() {
  if (process.env.NODE_ENV !== "development" && process.env.VERCEL_ENV !== "preview") {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background text-primary">
      <header className="border-b border-primary/12 bg-white">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-7">
          <span className="inline-flex items-center gap-2 font-serif text-xl font-semibold">
            <span className="grid size-9 place-items-center rounded-lg bg-primary">
              <Image src="/logo.svg" alt="" width={26} height={22} />
            </span>
            MyHelper.me
          </span>
          <p className="text-right text-xs font-semibold text-primary/80 sm:text-sm">Mitgliederansicht · Vorschau</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-4 sm:px-7 sm:py-7">
        <OrganisationProfile profile={sampleProfile} contactActions={<PreviewContactActions />} />
        <p className="mt-4 text-sm text-primary/80">
          Unternehmen, Telefonnummer, Preise und Bewertungen sind Beispieldaten.
        </p>
      </main>
    </div>
  );
}
