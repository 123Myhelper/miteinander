"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import GoogleSignInLink from "@/components/GoogleSignInLink";
import { useAuth, type GoogleDetails } from "@/context/AuthContext";
import { useTranslation } from "@/context/LanguageContext";
import { trackCompletedRegistration } from "@/lib/registrationPixel";

interface Session {
  linked: boolean;
  firstName: string;
  lastName: string;
}

const roles = [
  ["care_recipient", "seek"],
  ["care_giver", "offer"],
] as const;

export default function GoogleOnboarding() {
  const router = useRouter();
  const { completeGoogleLogin, isLoading: authLoading } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function readSession() {
      const status = new URLSearchParams(window.location.search).get("status");
      try {
        const response = await fetch("/api/auth/google/session", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Missing session");
        const { data } = await response.json();
        if (!controller.signal.aborted) setSession(data);
      } catch {
        if (!controller.signal.aborted) setError(status === "email" ? "email" : "retry");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void readSession();
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || pending) return;

    const form = new FormData(event.currentTarget);
    const role = form.get("role");
    const details: GoogleDetails = session.linked ? {} : {
      role: role === "care_recipient" || role === "care_giver" ? role : undefined,
      firstName: String(form.get("firstName") || ""),
      lastName: String(form.get("lastName") || ""),
      terms: form.get("terms") === "on",
    };

    setPending(true);
    setError("");
    const result = await completeGoogleLogin(details);
    if (!result.success) {
      if (result.code === "GOOGLE_EXISTING_EMAIL" || result.code === "GOOGLE_ACCOUNT_UNAVAILABLE") {
        setError("existing");
        setSession(null);
      } else if (result.code === "GOOGLE_DETAILS_REQUIRED") {
        setError("details");
      } else {
        setError("retry");
        setSession(null);
      }
      setPending(false);
      return;
    }

    if (result.registrationCompleted) trackCompletedRegistration();
    const dashboard = result.role === "care_giver" ? "/caregiver" : "/dashboard";
    router.replace(result.registrationCompleted ? dashboard + "/profile" : dashboard);
  }

  return (
    <main className="mx-auto max-w-lg px-5 py-10 text-primary sm:py-16">
      <Link href="/alltagshilfe" className="mb-5 inline-block font-bold underline underline-offset-4">MyHelper.me</Link>
      <section className="rounded-2xl border border-primary/15 bg-white p-5 sm:p-8">
        <h1 className="font-serif text-3xl font-semibold">
          {t(session && !session.linked ? "google.createTitle" : "google.title")}
        </h1>
        {loading && <p className="mt-4" role="status">{t("google.loading")}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-900">{t(`google.${error}`)}</p>}
        {!loading && !session && (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <GoogleSignInLink />
            <Link href="/login" className="font-semibold underline underline-offset-4">{t("google.emailLogin")}</Link>
          </div>
        )}
        {session && (
          <form onSubmit={submit} className="mt-5 space-y-5">
            {!session.linked && (
              <>
                <p>{t("google.later")}</p>
                <p className="text-sm">{t("google.accountEmail")}</p>
                {!session.firstName && (
                  <label className="block font-medium">
                    {t("register.firstName")}
                    <input className="mt-1 block min-h-11 w-full rounded-lg border border-primary/40 px-3 focus-visible:outline-2" autoComplete="given-name" name="firstName" required maxLength={100} />
                  </label>
                )}
                {!session.lastName && (
                  <label className="block font-medium">
                    {t("register.lastName")}
                    <input className="mt-1 block min-h-11 w-full rounded-lg border border-primary/40 px-3 focus-visible:outline-2" autoComplete="family-name" name="lastName" required maxLength={100} />
                  </label>
                )}
                <fieldset className="space-y-2">
                  <legend className="mb-2 font-semibold">{t("google.chooseRole")}</legend>
                  {roles.map(([id, label]) => (
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-primary/30 px-3" key={id}>
                      <input name="role" type="radio" value={id} required className="size-5 accent-primary" />
                      {t(`landing.${label}`)}
                    </label>
                  ))}
                </fieldset>
                <label className="flex items-start gap-3">
                  <input aria-describedby="google-privacy" name="terms" type="checkbox" required className="mt-1 size-5 shrink-0 accent-primary" />
                  <span>{t("google.acceptTerms")}</span>
                </label>
                <p id="google-privacy" className="text-sm">
                  <Link href="/agb" target="_blank" rel="noopener" className="underline underline-offset-4">{t("landing.terms")}</Link>
                  {" · "}
                  <Link href="/datenschutz" target="_blank" rel="noopener" className="underline underline-offset-4">{t("landing.privacy")}</Link>
                </p>
              </>
            )}
            <button type="submit" disabled={pending || authLoading} className="min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:opacity-65">
              {t(pending ? "google.loading" : session.linked ? "google.next" : "google.create")}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
