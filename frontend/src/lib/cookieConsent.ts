import { registrationConversionsApiEnabled } from './registrationPixelConfig';

export const COOKIE_CONSENT_KEY = 'myhelper_cookie_consent';
export const OPEN_COOKIE_SETTINGS = 'myhelper:open-cookie-settings';
export const COOKIE_CONSENT_CHANGED = 'myhelper:cookie-consent-changed';
// Version 3 covers server-to-server sharing. Existing Pixel-only choices are version 2.
export const MARKETING_CONSENT_VERSION = registrationConversionsApiEnabled ? 3 : 2;

export interface CookieConsentChoice {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  marketingVersion?: number;
  timestamp: string;
}

export function readCookieConsent(): CookieConsentChoice | null {
  try {
    const stored = JSON.parse(window.localStorage.getItem(COOKIE_CONSENT_KEY) ?? 'null');
    if (
      stored?.necessary !== true ||
      typeof stored.analytics !== 'boolean' ||
      typeof stored.marketing !== 'boolean' ||
      typeof stored.timestamp !== 'string'
    ) {
      return null;
    }
    return stored;
  } catch {
    return null;
  }
}

export function hasRegistrationMarketingConsent(choice: CookieConsentChoice | null): boolean {
  return choice?.marketing === true && choice.marketingVersion === MARKETING_CONSENT_VERSION;
}
