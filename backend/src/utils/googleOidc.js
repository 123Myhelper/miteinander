const { createHash, randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

function requireWebUrl(raw) {
  const url = new URL(raw);
  if (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) {
    return url;
  }
  throw new Error('Google sign-in requires HTTPS or a loopback test URL.');
}

function googleSettings(env = process.env) {
  if (env.GOOGLE_SIGN_IN_ENABLED !== 'true') return null;
  try {
    const { GOOGLE_OAUTH_CLIENT_ID: clientId, GOOGLE_OAUTH_CLIENT_SECRET: clientSecret,
      GOOGLE_OAUTH_COOKIE_SECRET: cookieSecret } = env;
    if (!clientId || !clientSecret || !cookieSecret || cookieSecret.length < 32 ||
        cookieSecret === env.JWT_SECRET || !env.JWT_SECRET || env.JWT_SECRET === 'default-secret-change-me') return null;
    const redirect = requireWebUrl(env.GOOGLE_OAUTH_REDIRECT_URI);
    const frontend = requireWebUrl(env.FRONTEND_URL);
    if (redirect.pathname !== '/api/auth/google/callback' || redirect.search || redirect.hash) return null;
    // The browser must send the HttpOnly cookies to the API while on the configured site.
    if (redirect.username || redirect.password || redirect.origin !== frontend.origin) return null;
    return { clientId, clientSecret, cookieSecret, redirectUri: redirect.href,
      frontendOrigin: frontend.origin, secure: redirect.protocol === 'https:' };
  } catch {
    return null;
  }
}

function newChallenge() {
  const secret = () => randomBytes(32).toString('base64url');
  return { state: secret(), nonce: secret(), codeVerifier: secret() };
}

function authUrl(client, challenge) {
  return client.generateAuthUrl({
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
    state: challenge.state,
    nonce: challenge.nonce,
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(challenge.codeVerifier).digest('base64url'),
  });
}

function createGoogleClient(settings) {
  return new OAuth2Client(settings.clientId, settings.clientSecret, settings.redirectUri);
}

function seal(settings, purpose, payload) {
  return jwt.sign(payload, settings.cookieSecret, {
    algorithm: 'HS256', issuer: 'myhelper-google', audience: purpose, expiresIn: '10m',
  });
}

function open(settings, purpose, value) {
  if (!value) return null;
  try {
    return jwt.verify(value, settings.cookieSecret, {
      issuer: 'myhelper-google', audience: purpose, algorithms: ['HS256'],
    });
  } catch {
    return null;
  }
}

function accountClaims(claims, nonce) {
  if (!claims || claims.nonce !== nonce || claims.email_verified !== true ||
      typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 255 ||
      typeof claims.email !== 'string' || claims.email.length > 255) return null;

  const email = claims.email.trim().toLowerCase();
  // Google can attest current mailbox ownership for Gmail and Google Workspace.
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return null;
  if (!email.endsWith('@gmail.com') && !(typeof claims.hd === 'string' && claims.hd)) return null;
  const firstName = typeof claims.given_name === 'string' ? claims.given_name.trim().slice(0, 100) : '';
  const lastName = typeof claims.family_name === 'string' ? claims.family_name.trim().slice(0, 100) : '';
  return { subject: claims.sub, email, firstName, lastName };
}

module.exports = { googleSettings, createGoogleClient, newChallenge, authUrl, seal, open, accountClaims };
