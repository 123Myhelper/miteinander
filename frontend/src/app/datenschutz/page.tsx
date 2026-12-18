'use client';

import { useTranslation } from "@/context/LanguageContext";
import LegalPageLayout from "@/components/legal/LegalPageLayout";
import { OPEN_COOKIE_SETTINGS } from "@/lib/cookieConsent";
import { registrationPixelEnabled } from "@/lib/registrationPixelConfig";

const pixelPrivacyText = {
  thirdPartyServices: 'privacy.thirdPartyServicesWithPixelText',
  metaPixel: 'privacy.activeMetaPixelText',
  internationalTransfers: 'privacy.internationalTransfersWithPixelText',
} as const;

const googleSignInEnabled = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED === "true";

export default function Datenschutz() {
  const { t } = useTranslation();

  const sections = [
    'scope',
    'dataCategories',
    'legalBases',
    'hosting',
    'serverLogs',
    'accounts',
    'sensitiveData',
    'authentication',
    'profiles',
    'communication',
    'emailDelivery',
    'payments',
    'cookiesAndStorage',
    'localStorage',
    'fonts',
    'thirdPartyServices',
    'googleAnalytics',
    'googleAds',
    'metaPixel',
    'hotjar',
    'googleMaps',
    'youtube',
    'recipients',
    'internationalTransfers',
    'retention',
    'security',
    'rights',
    'withdrawalAndObjection',
    'complaint',
    'automatedDecisionMaking',
    'policyUpdates',
  ] as const;
  
  return (
    <LegalPageLayout title={t('privacy.title')}>
      <div className="space-y-6">
        <h2 className="text-2xl font-serif text-primary mt-8 mb-4">
          {t('privacy.controller')}
        </h2>
        <p>
          {t('privacy.controllerText')}
        </p>
        <p>
          Rhoda Fideler
          <br />
          MyHelper.me
          <br />
          Im Hof 16
          <br />
          88069 Tettnang
        </p>
        <p>
          {t('imprint.phone')}: 07542 95 301 49
          <br />
          {t('imprint.email')}: info@myhelper.me
        </p>

        {sections.map((section) => {
          const pixelText = registrationPixelEnabled && section in pixelPrivacyText
            ? pixelPrivacyText[section as keyof typeof pixelPrivacyText]
            : null;

          const sectionText = googleSignInEnabled && section === 'cookiesAndStorage'
            ? 'privacy.googleCookiesAndStorageText'
            : pixelText ?? `privacy.${section}Text`;

          return (
            <section key={section}>
              <h2 className="text-2xl font-serif text-primary mt-8 mb-4">
                {t(`privacy.${section}`)}
              </h2>
              <p>
                {t(sectionText)}
              </p>
              {section === 'authentication' && googleSignInEnabled && (
                <div className="mt-3 space-y-3">
                  <h3 className="font-semibold">{t('privacy.googleSignIn')}</h3>
                  <p>{t('privacy.googleSignInText')}</p>
                  <a className="inline-block text-primary underline" href="https://policies.google.com/privacy">
                    {t('privacy.googlePrivacyLink')}
                  </a>
                </div>
              )}
              {section === 'internationalTransfers' && googleSignInEnabled && (
                <div className="mt-3 space-y-3">
                  <p>{t('privacy.googleTransfersText')}</p>
                  <a className="inline-block text-primary underline" href="https://policies.google.com/privacy/frameworks">
                    {t('privacy.googleTransfersLink')}
                  </a>
                </div>
              )}
              {section === 'metaPixel' && registrationPixelEnabled && (
                <div className="mt-3 space-y-2 text-primary">
                  <a className="block underline" href="https://www.facebook.com/privacy/policy/">
                    {t('privacy.metaPrivacyLink')}
                  </a>
                  <a className="block underline" href="https://www.facebook.com/legal/controller_addendum">
                    {t('privacy.metaControllerLink')}
                  </a>
                  <button
                  type="button"
                  className="underline"
                  onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
                >
                    {t('cookie.title')}
                  </button>
                </div>
              )}
            </section>
          );
        })}

        <p>
          {t(registrationPixelEnabled ? 'privacy.pixelLastUpdated' : 'privacy.lastUpdated')}
        </p>
      </div>
    </LegalPageLayout>
  );
}
