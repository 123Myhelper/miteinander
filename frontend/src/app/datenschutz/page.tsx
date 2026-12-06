'use client';

import { useTranslation } from "@/context/LanguageContext";
import LegalPageLayout from "@/components/legal/LegalPageLayout";
import { OPEN_COOKIE_SETTINGS } from "@/lib/cookieConsent";
import { registrationConversionsApiEnabled, registrationMarketingEnabled } from "@/lib/registrationPixelConfig";

const pixelPrivacyText = {
  thirdPartyServices: 'privacy.thirdPartyServicesWithPixelText',
  metaPixel: 'privacy.activeMetaPixelText',
  internationalTransfers: 'privacy.internationalTransfersWithPixelText',
} as const;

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
          const pixelText = registrationMarketingEnabled && section in pixelPrivacyText
            ? pixelPrivacyText[section as keyof typeof pixelPrivacyText]
            : null;

          return (
            <section key={section}>
              <h2 className="text-2xl font-serif text-primary mt-8 mb-4">
                {t(`privacy.${section}`)}
              </h2>
              <p>
                {t(section === 'metaPixel' && registrationConversionsApiEnabled
                  ? 'privacy.activeMetaConversionsApiText'
                  : pixelText ?? `privacy.${section}Text`)}
              </p>
              {section === 'cookiesAndStorage' && registrationConversionsApiEnabled && (
                <p className="mt-3">{t('privacy.metaAttributionCookiesText')}</p>
              )}
              {section === 'metaPixel' && registrationMarketingEnabled && (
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
          {t(registrationConversionsApiEnabled
            ? 'privacy.conversionsApiLastUpdated'
            : registrationMarketingEnabled ? 'privacy.pixelLastUpdated' : 'privacy.lastUpdated')}
        </p>
      </div>
    </LegalPageLayout>
  );
}
