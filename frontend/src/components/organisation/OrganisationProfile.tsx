import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { MapPin, Star } from "lucide-react";

type ProfileImage = {
  source: string | StaticImageData;
  alt: string;
};

export type OrganisationProfileData = {
  name: string;
  type: string;
  city: string;
  description: string;
  serviceArea: string;
  logo: ProfileImage;
  cover: ProfileImage;
  officeHours: string;
  services: { name: string; description: string }[];
  prices: { service: string; price: string }[];
  pricingNote: string;
  reviews: {
    id: string;
    displayName: string;
    service: string;
    rating: number;
    comment: string;
    confirmedVisit: boolean;
  }[];
};

const formatRating = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const panelClass = "min-w-0 rounded-2xl border border-primary/12 bg-white p-5 sm:p-7";

export default function OrganisationProfile({
  profile,
  contactActions,
}: {
  profile: OrganisationProfileData;
  contactActions: ReactNode;
}) {
  const { reviews } = profile;
  const averageRating = reviews.length
    ? formatRating.format(reviews.reduce((total, review) => total + review.rating, 0) / reviews.length)
    : null;

  return (
    <article aria-labelledby="organisation-name" className="space-y-4 sm:space-y-5">
      <header className="overflow-hidden rounded-3xl border border-primary/12 bg-white">
        <div className="relative aspect-[8/3] max-h-56 min-h-32 overflow-hidden bg-primary/10 sm:max-h-64">
          <Image
            src={profile.cover.source}
            alt={profile.cover.alt}
            fill
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover object-[center_33%]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-5 p-5 sm:p-8">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-primary/80">
              {profile.type}
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" />
                {profile.city}
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-3 sm:gap-4">
              <Image
                src={profile.logo.source}
                alt={profile.logo.alt}
                width={64}
                height={64}
                className="size-12 shrink-0 rounded-xl border border-primary/12 bg-primary/5 object-contain sm:size-16"
              />
              <h1
                id="organisation-name"
                className="min-w-0 font-serif text-[clamp(1.7rem,5vw,3.8rem)] leading-[1.08] font-semibold tracking-tight break-words"
              >
                {profile.name}
              </h1>
            </div>
            <p className="mt-3 max-w-[57ch] leading-relaxed text-primary/85">
              {profile.description}
            </p>
          </div>

          {averageRating && (
            <a
              href="#bewertungen"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Star className="size-4 fill-current text-amber-800" aria-hidden="true" />
              {averageRating} von 5
              <span className="text-sm font-normal">· Bewertungen</span>
            </a>
          )}
        </div>

        <section
          aria-labelledby="organisation-contact"
          className="grid gap-4 bg-primary p-5 text-white sm:p-7 lg:grid-cols-[1fr_1.5fr] lg:items-center"
        >
          <div>
            <h2 id="organisation-contact" className="text-lg font-bold">
              Direkt mit dem Pflegedienst sprechen
            </h2>
            <p className="mt-1 text-sm text-white/85">{profile.officeHours}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">{contactActions}</div>
        </section>
      </header>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        <section
          aria-labelledby="organisation-prices"
          className="min-w-0 rounded-2xl border border-primary/12 bg-primary/6 p-5 sm:p-7 lg:col-start-2 lg:row-start-1"
        >
          <h2 id="organisation-prices" className="font-serif text-2xl font-semibold sm:text-3xl">
            Preise
          </h2>
          <dl className="mt-3 divide-y divide-primary/15 border-y border-primary/15">
            {profile.prices.map(({ service, price }) => (
              <div key={service} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 py-2.5">
                <dt>{service}</dt>
                <dd className="text-right font-bold">{price}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-primary/85">{profile.pricingNote}</p>
          <p className="mt-4 text-sm">
            <strong className="block">Einsatzgebiet</strong>
            {profile.serviceArea}
          </p>
        </section>

        <section
          aria-labelledby="organisation-services"
          className={`${panelClass} lg:col-start-1 lg:row-start-1`}
        >
          <h2 id="organisation-services" className="font-serif text-2xl font-semibold sm:text-3xl">
            Leistungen
          </h2>
          <ul className="mt-3 divide-y divide-primary/12 border-t border-primary/12">
            {profile.services.map(({ name, description }) => (
              <li key={name} className="py-3 last:pb-0">
                <h3 className="font-bold">{name}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-primary/85">{description}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section id="bewertungen" aria-labelledby="organisation-reviews" className={`scroll-mt-5 ${panelClass}`}>
        <h2 id="organisation-reviews" className="font-serif text-2xl font-semibold sm:text-3xl">
          Bewertungen
        </h2>
        {reviews.length ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {reviews.map((review) => (
              <li key={review.id} className="min-w-0 rounded-xl border border-primary/12 bg-background p-4">
                <p className="inline-flex items-center gap-1.5 text-sm font-bold">
                  <Star className="size-4 fill-current text-amber-800" aria-hidden="true" />
                  {formatRating.format(review.rating)} von 5
                </p>
                <blockquote className="my-2 leading-relaxed">„{review.comment}“</blockquote>
                <p className="text-sm text-primary/85">
                  <strong className="text-primary">{review.displayName}</strong> · {review.service}
                  {review.confirmedVisit && " · Bestätigter Einsatz"}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-primary/85">Für diesen Anbieter gibt es noch keine Bewertungen.</p>
        )}
      </section>
    </article>
  );
}
