import { hasRegistrationMarketingConsent, readCookieConsent } from './cookieConsent';
import { registrationConversionsApiEnabled } from './registrationPixelConfig';

const META_CLICK_ID = /^[A-Za-z0-9_-]{1,500}$/;
const MAX_COOKIE_AGE = 90 * 24 * 60 * 60;

export function updateMetaClickCookie(): void {
  if (!registrationConversionsApiEnabled) return;

  if (!hasRegistrationMarketingConsent(readCookieConsent())) {
    document.cookie = '_fbc=; Max-Age=0; Path=/; SameSite=Lax; Secure';
    return;
  }

  const clickId = new URLSearchParams(window.location.search).get('fbclid');
  if (clickId && META_CLICK_ID.test(clickId)) {
    document.cookie = `_fbc=fb.1.${Date.now()}.${clickId}; Max-Age=${MAX_COOKIE_AGE}; Path=/; SameSite=Lax; Secure`;
  }
}

export function readMetaClickIds(): { fbc?: string; fbp?: string } {
  if (!registrationConversionsApiEnabled || !hasRegistrationMarketingConsent(readCookieConsent())) return {};

  const cookies = document.cookie.split('; ');
  return {
    fbc: cookies.find((cookie) => cookie.startsWith('_fbc='))?.slice(5),
    fbp: cookies.find((cookie) => cookie.startsWith('_fbp='))?.slice(5),
  };
}
