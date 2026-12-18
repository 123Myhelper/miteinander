"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HandHeart, Heart, MessageCircle, Search, UserRound } from "lucide-react";
import GoogleSignInLink, { googleSignInEnabled } from "@/components/GoogleSignInLink";
import { useTranslation } from "@/context/LanguageContext";

const registrationOptions = [
  { key: "seek", href: "/registrieren?rolle=suchen", icon: Heart },
  { key: "offer", href: "/registrieren?rolle=anbieten", icon: HandHeart },
] as const;

const steps = [
  { key: "profile", icon: UserRound },
  { key: "find", icon: Search },
  { key: "contact", icon: MessageCircle },
] as const;

const captionTracks = [
  { locale: "de", label: "Deutsch" },
  { locale: "en", label: "English" },
  { locale: "fr", label: "Français" },
] as const;

export default function CampaignLanding() {
  const { locale, t } = useTranslation();

  return (
    <div className="min-h-screen bg-background text-primary">
      <header className="border-b border-primary/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-5 px-5 py-3.5 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-4">
            <span className="grid size-10 place-items-center rounded-xl bg-primary sm:size-11">
              <Image src="/logo.svg" alt="" width={28} height={24} className="h-auto w-7" />
            </span>
            MyHelper.me
          </Link>
          <Link href="/login" className="rounded-lg px-2 py-2 text-sm font-bold underline decoration-primary/35 underline-offset-4 hover:decoration-primary focus-visible:outline-2 sm:text-base">
            {t("landing.login")}
          </Link>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="landing-heading"
          className="bg-[radial-gradient(ellipse_at_88%_13%,#dceae2_0%,transparent_60%)]"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-9 pb-12 sm:px-8 sm:pt-14 md:pb-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-16 lg:py-14">
            <div>
              <h1 id="landing-heading" className="max-w-[13ch] font-serif text-[clamp(2.5rem,6.6vw,4.75rem)] leading-[1.05] font-semibold tracking-[-0.035em]">
                {t("landing.title")}
              </h1>
              <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-primary/90 sm:mt-6 sm:text-xl">
                {t("landing.intro")}
              </p>

              <div className="mt-6 max-w-xl sm:mt-8" aria-labelledby="landing-register">
                <h2 id="landing-register" className="text-sm font-bold sm:text-base">{t("landing.register")}</h2>
                {googleSignInEnabled && (
                  <div className="mt-3">
                    <GoogleSignInLink />
                    <p className="mt-3 text-sm">{t("google.emailAlternative")}</p>
                  </div>
                )}
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                  {registrationOptions.map(({ key, href, icon: Icon }) => (
                    <Link
                      key={key}
                      href={href}
                      className={`flex min-h-13 items-center gap-2.5 rounded-xl border-2 border-primary px-3 py-2.5 text-sm font-bold leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-3.5 sm:text-base ${
                        key === "seek"
                          ? "bg-primary text-white hover:bg-primary-light"
                          : "bg-white/80 text-primary hover:bg-white"
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-5 shrink-0" />
                      <span className="grow">{t(`landing.${key}`)}</span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <figure className="mx-auto w-full max-w-[16rem] sm:max-w-[17rem] lg:mx-0 lg:justify-self-center">
              <video
                aria-label={t("landing.video")}
                className="block aspect-[9/16] w-full rounded-[1.65rem] bg-primary shadow-[0_18px_48px_-20px_#1a4a4a85]"
                controls
                playsInline
                preload="none"
                poster="/alltagshilfe/myhelper-garten.jpg"
                width={720}
                height={1280}
              >
                <source src="/alltagshilfe/myhelper-erklaert.mp4" type="video/mp4" />
                {captionTracks.map(({ locale: trackLocale, label }) => (
                  <track
                    key={trackLocale}
                    kind="captions"
                    src={`/alltagshilfe/untertitel-${trackLocale}.vtt`}
                    srcLang={trackLocale}
                    label={label}
                    default={locale === trackLocale}
                  />
                ))}
                <a href="/alltagshilfe/myhelper-erklaert.mp4">{t("landing.video")}</a>
              </video>
              <figcaption className="mt-3 text-center text-sm font-semibold text-primary">
                {t("landing.video")}
              </figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="landing-steps" className="border-y border-primary/10 bg-white/70">
          <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
            <h2 id="landing-steps" className="font-serif text-3xl leading-tight font-semibold sm:text-4xl">
              {t("landing.how")}
            </h2>
            <ol className="mt-6 grid gap-3 md:grid-cols-3">
              {steps.map(({ key, icon: Icon }) => (
                <li key={key} className="rounded-2xl border border-primary/12 bg-background/70 p-5 sm:p-6">
                  <Icon aria-hidden="true" className="mb-3 size-6" />
                  <h3 className="text-lg font-bold">{t(`landing.steps.${key}.title`)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-primary/90 sm:text-base">
                    {t(`landing.steps.${key}.description`)}
                  </p>
                </li>
              ))}
            </ol>
            <p className="mt-6 max-w-3xl text-sm leading-relaxed text-primary/90 sm:text-base">
              {t("landing.note")}{" "}
              <Link href="/faq" className="rounded font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
                {t("landing.faq")}
              </Link>
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-3 px-5 py-6 text-sm sm:px-8">
        <Link className="underline underline-offset-4" href="/impressum">{t("landing.imprint")}</Link>
        <Link className="underline underline-offset-4" href="/datenschutz">{t("landing.privacy")}</Link>
        <Link className="underline underline-offset-4" href="/agb">{t("landing.terms")}</Link>
      </footer>
    </div>
  );
}
