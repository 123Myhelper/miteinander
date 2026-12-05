import { hasRegistrationMarketingConsent, readCookieConsent } from './cookieConsent';

const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';
export const registrationPixelEnabled = /^\d+$/.test(pixelId);

export function trackCompletedRegistration(): void {
  if (!registrationPixelEnabled || !hasRegistrationMarketingConsent(readCookieConsent())) {
    return;
  }

  // The image Pixel cannot read the registration form or account storage.
  // An origin-only referrer excludes paths and query strings.
  const eventUrl = new URL('https://www.facebook.com/tr');
  eventUrl.searchParams.set('id', pixelId);
  eventUrl.searchParams.set('ev', 'CompleteRegistration');

  const image = new Image(1, 1);
  image.referrerPolicy = 'origin';
  image.hidden = true;
  image.alt = '';
  image.onload = image.onerror = () => image.remove();
  document.body.append(image);
  image.src = eventUrl.href;
}
