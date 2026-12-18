const assert = require('node:assert/strict');
const { test } = require('node:test');
const { accountClaims, authUrl, createGoogleClient, googleSettings, newChallenge, open, seal } = require('./googleOidc');

const env = {
  GOOGLE_SIGN_IN_ENABLED: 'true',
  GOOGLE_OAUTH_CLIENT_ID: 'test-client',
  GOOGLE_OAUTH_CLIENT_SECRET: 'test-only',
  GOOGLE_OAUTH_COOKIE_SECRET: 'qa-cookie-secret-with-at-least-32-characters',
  GOOGLE_OAUTH_REDIRECT_URI: 'https://example.test/api/auth/google/callback',
  FRONTEND_URL: 'https://example.test',
  JWT_SECRET: 'test-only-jwt-secret',
};

test('Google remains off by default and rejects unsafe callback configuration', () => {
  assert.equal(googleSettings({}), null);
  assert.equal(googleSettings({ ...env, JWT_SECRET: env.GOOGLE_OAUTH_COOKIE_SECRET }), null);
  assert.equal(googleSettings({ ...env, JWT_SECRET: '' }), null);
  assert.equal(googleSettings({ ...env, FRONTEND_URL: 'https://other.example.test' }), null);
  assert.equal(googleSettings({ ...env, GOOGLE_OAUTH_REDIRECT_URI: env.GOOGLE_OAUTH_REDIRECT_URI + '?x=y' }), null);
  assert.equal(googleSettings(env).secure, true);
});

test('authorization request includes state, nonce and S256 with minimal scopes', () => {
  const challenge = newChallenge();
  const url = new URL(authUrl(createGoogleClient(googleSettings(env)), challenge));
  assert.equal(url.origin, 'https://accounts.google.com');
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('redirect_uri'), env.GOOGLE_OAUTH_REDIRECT_URI);
  assert.equal(url.searchParams.get('scope'), 'openid email profile');
  assert.equal(url.searchParams.get('state'), challenge.state);
  assert.equal(url.searchParams.get('nonce'), challenge.nonce);
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.match(url.searchParams.get('code_challenge'), /^[A-Za-z0-9_-]{43}$/);
  assert.ok(!url.href.includes(challenge.codeVerifier));
});

test('temporary cookies reject cross-purpose use and tampering', () => {
  const settings = googleSettings(env);
  const challenge = newChallenge();
  const cookie = seal(settings, 'challenge', challenge);
  assert.equal(open(settings, 'challenge', cookie).nonce, challenge.nonce);
  assert.equal(open(settings, 'account', cookie), null);
  assert.equal(open(settings, 'challenge', cookie + 'a'), null);
});

test('only authoritative verified emails with the expected nonce can onboard', () => {
  const identity = {
    sub: 'synthetic-id', email_verified: true, email: ' QA@gmail.com ',
    given_name: 'Test', family_name: 'Person', nonce: 'known',
  };
  assert.deepEqual(accountClaims(identity, 'known'), {
    subject: 'synthetic-id', email: 'qa@gmail.com', firstName: 'Test', lastName: 'Person',
  });
  assert.equal(accountClaims(identity, 'wrong'), null);
  assert.equal(accountClaims({ ...identity, email_verified: false }, 'known'), null);
  assert.equal(accountClaims({ ...identity, email: 'qa@example.test' }, 'known'), null);
  assert.equal(accountClaims({ ...identity, email: 'qa@example.test', hd: 'example.test' }, 'known').email,
    'qa@example.test');
});
