import {
  COOKIE_CONSENT_CHANGED,
  hasRegistrationMarketingConsent,
  readCookieConsent,
} from './cookieConsent';
import {
  registrationPixelEnabled,
  REGISTRATION_PIXEL_PATH,
  REGISTRATION_PIXEL_READY,
  TRACK_REGISTRATION,
} from './registrationPixelConfig';

function hasConsent(): boolean {
  return hasRegistrationMarketingConsent(readCookieConsent());
}

export function trackCompletedRegistration(eventId: string): void {
  if (!registrationPixelEnabled || !hasConsent()) return;

  // Keep the frame outside React so the verification redirect doesn't cancel it.
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Registration measurement';
  frame.referrerPolicy = 'no-referrer';
  frame.sandbox.add('allow-scripts');
  frame.src = REGISTRATION_PIXEL_PATH;

  const timer = window.setTimeout(dispose, 15_000);
  window.addEventListener('message', onFrameReady);
  window.addEventListener('storage', cancelOnWithdrawal);
  window.addEventListener(COOKIE_CONSENT_CHANGED, cancelOnWithdrawal);
  document.body.append(frame);

  function onFrameReady(event: MessageEvent): void {
    if (
      event.source !== frame.contentWindow ||
      event.origin !== 'null' ||
      event.data !== REGISTRATION_PIXEL_READY
    ) {
      return;
    }

    window.removeEventListener('message', onFrameReady);
    if (!hasConsent()) {
      dispose();
      return;
    }

    // Sandboxed documents have an opaque origin. Address only this frame and
    // include just the command and random ID shared with the server.
    frame.contentWindow?.postMessage({ type: TRACK_REGISTRATION, eventId }, '*');
  }

  function cancelOnWithdrawal(): void {
    if (!hasConsent()) dispose();
  }

  function dispose(): void {
    window.clearTimeout(timer);
    window.removeEventListener('message', onFrameReady);
    window.removeEventListener('storage', cancelOnWithdrawal);
    window.removeEventListener(COOKIE_CONSENT_CHANGED, cancelOnWithdrawal);
    frame.remove();
  }
}
