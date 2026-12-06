import { randomBytes } from 'node:crypto';
import {
  registrationPixelId,
  REGISTRATION_EVENT_ID_PATTERN,
  REGISTRATION_PIXEL_READY,
  TRACK_REGISTRATION,
} from '@/lib/registrationPixelConfig';

export function GET(request: Request): Response {
  if (!registrationPixelId || new URL(request.url).search) {
    return new Response(null, { status: 404 });
  }

  const nonce = randomBytes(16).toString('base64');
  const contentSecurityPolicy = [
    "default-src 'none'",
    "sandbox allow-scripts",
    "frame-ancestors 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    `script-src 'nonce-${nonce}' https://connect.facebook.net`,
    "img-src https://www.facebook.com",
    "connect-src https://www.facebook.com https://connect.facebook.net",
  ].join('; ');

  const frameDocument = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Registration measurement</title>
  <script nonce="${nonce}">
    (() => {
      if (window.parent === window || window.location.search || window.location.hash) return;

      const parentOrigin = new URL(window.location.href).origin;
      const eventIdPattern = new RegExp(${JSON.stringify(REGISTRATION_EVENT_ID_PATTERN)}, 'i');
      function onTrack(event) {
        if (
          event.source !== window.parent ||
          event.origin !== parentOrigin ||
          event.data?.type !== ${JSON.stringify(TRACK_REGISTRATION)} ||
          typeof event.data.eventId !== 'string' ||
          !eventIdPattern.test(event.data.eventId)
        ) return;
        window.removeEventListener('message', onTrack);

        const pixelId = ${JSON.stringify(registrationPixelId)};
        function fbq() {
          if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
          else fbq.queue.push(arguments);
        }
        fbq.push = fbq;
        fbq.loaded = true;
        fbq.version = '2.0';
        fbq.queue = [];
        window.fbq = window._fbq = fbq;

        fbq('set', 'autoConfig', false, pixelId);
        fbq('init', pixelId);
        fbq('track', 'CompleteRegistration', {}, { eventID: event.data.eventId });

        const script = document.createElement('script');
        script.async = true;
        script.referrerPolicy = 'no-referrer';
        script.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.append(script);
      }

      window.addEventListener('message', onTrack);
      window.parent.postMessage(${JSON.stringify(REGISTRATION_PIXEL_READY)}, parentOrigin);
    })();
  </script>
</head>
<body></body>
</html>`;

  return new Response(frameDocument, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': contentSecurityPolicy,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
