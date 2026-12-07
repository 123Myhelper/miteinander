const { isIP } = require('node:net');
const { isEnabled } = require('../config/features');

const MARKETING_CONSENT_VERSION = 3;
const GRAPH_API_VERSION = 'v26.0';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const META_CLICK_COOKIE = /^fb\.1\.\d{13}\.[A-Za-z0-9_-]{1,500}$/;
const META_BROWSER_COOKIE = /^fb\.1\.\d{13}\.\d{1,32}$/;

function configuredOrigin() {
  try {
    const url = new URL(process.env.FRONTEND_URL);
    return url.protocol === 'https:' ? url.origin : null;
  } catch {
    return null;
  }
}

async function sendRegistrationConversion({ browserPixelId, consent, eventId, fbc, fbp, ip, userAgent }) {
  if (!isEnabled('metaConversionsApi') || consent?.granted !== true ||
      consent.version !== MARKETING_CONSENT_VERSION ||
      typeof eventId !== 'string' || !UUID_V4.test(eventId)) return;

  const pixelId = process.env.META_PIXEL_ID?.trim();
  const token = process.env.META_CAPI_ACCESS_TOKEN?.trim();
  const origin = configuredOrigin();
  const testCode = process.env.META_CAPI_TEST_EVENT_CODE?.trim();
  if (!pixelId || !/^\d{8,25}$/.test(pixelId) || !token || !origin ||
      typeof userAgent !== 'string' || !userAgent || userAgent.length > 1024 ||
      (process.env.NODE_ENV === 'production' ? Boolean(testCode) : !testCode)) return;

  // Meta deduplicates only within one Pixel ID. The browser reports the ID its
  // Pixel uses, or null when the browser Pixel is off and no duplicate can exist.
  if (browserPixelId !== null && browserPixelId !== pixelId) {
    console.warn('Meta registration event skipped: browser Pixel ID does not match', eventId);
    return;
  }

  const userData = { client_user_agent: userAgent };
  // Express supplies req.ip. Never read untrusted forwarding headers here.
  const address = typeof ip === 'string' ? ip.replace(/^::ffff:/i, '') : '';
  if (isIP(address) && address !== '::1' && !address.startsWith('127.')) {
    userData.client_ip_address = address;
  }
  if (typeof fbc === 'string' && META_CLICK_COOKIE.test(fbc)) userData.fbc = fbc;
  if (typeof fbp === 'string' && META_BROWSER_COOKIE.test(fbp)) userData.fbp = fbp;

  const payload = {
    data: [{
      event_name: 'CompleteRegistration',
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId,
      action_source: 'website',
      event_source_url: origin,
      user_data: userData,
    }],
  };
  if (testCode) payload.test_event_code = testCode;

  const response = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${pixelId}/events`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    redirect: 'error',
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) console.warn('Meta registration event rejected', response.status, eventId);
  await response.body?.cancel();
}

module.exports = { sendRegistrationConversion };
