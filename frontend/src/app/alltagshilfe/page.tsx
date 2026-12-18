import { createPublicMetadata } from "@/lib/seo";
import CampaignLanding from "./CampaignLanding";

export const metadata = createPublicMetadata({
  title: "Alltagshilfe finden oder anbieten",
  description:
    "Finden Sie Hilfe für Einkäufe, Spaziergänge und Termine oder bieten Sie Ihre Alltagshilfe an. Registrieren Sie sich kostenlos bei MyHelper.me.",
  path: "/alltagshilfe",
});

export default function AlltagshilfePage() {
  return <CampaignLanding />;
}
