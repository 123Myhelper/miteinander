"use client";

import Image from "next/image";
import { useTranslation } from "@/context/LanguageContext";

export const googleSignInEnabled = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED === "true";

export default function GoogleSignInLink() {
  const { t } = useTranslation();
  if (!googleSignInEnabled) return null;

  return (
    <a
      href="/api/auth/google/start"
      referrerPolicy="no-referrer"
      className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-sm border border-[#747775] bg-white px-3 text-sm font-medium text-[#1f1f1f] hover:bg-[#f8fafd] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:w-auto"
      style={{ fontFamily: '"Google Sans", Roboto, Arial, sans-serif' }}
    >
      <Image src="/alltagshilfe/google-g.png" width={18} height={18} className="size-[18px] object-contain" alt="" />
      {t("google.continue")}
    </a>
  );
}
