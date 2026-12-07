const assert = require('node:assert/strict');
const { test } = require('node:test');

const eventId = 'c587e136-33c4-4006-8ded-746d4720adc6';
const validConsent = { granted: true, version: 3 };
const frontendOrigin = 'https://qa.example.test';
const env = {
  META_CAPI_ENABLED: 'true',
  META_PIXEL_ID: '1234567890',
  META_CAPI_ACCESS_TOKEN: 'synthetic-qa-token',
  META_CAPI_TEST_EVENT_CODE: 'TEST123',
  FRONTEND_URL: frontendOrigin + '/landing?private=ignored',
  NODE_ENV: 'test',
};

const initialEnvironment = {};
for (const [key, value] of Object.entries(env)) {
  initialEnvironment[key] = process.env[key];
  process.env[key] = value;
}

const { sendRegistrationConversion } = require('./metaConversions');
const authShared = require.resolve('../controllers/authShared');
let registrationCreated = false;
let createError;
const model = {
  findOne: async () => null,
  create: async () => {
    if (createError) throw createError;
    registrationCreated = true;
    return { id: 1, email: 'registration@example.test', update: async () => {}, toJSON: () => ({}) };
  },
};
require.cache[authShared] = { loaded: true, exports: {
  models: { Admin: model, Support: model, CareGiver: model, CareRecipient: model },
  USER_ROLES: { CARE_GIVER: 'care_giver', CARE_RECIPIENT: 'care_recipient' },
  getModelByRole: () => model,
  CareNeed: { findAll: async () => [{ id: 1, key: 'synthetic' }] },
  generateVerificationCode: () => '123456',
  generateToken: () => 'synthetic',
  sendVerificationEmail: async () => {},
  sendNewRegistrationNotification: async () => {},
  successResponse: (_res, _body, _message, status) => status,
} };
const { register } = require('../controllers/authRegister');
delete require.cache[authShared];

function request(consent = validConsent) {
  return {
    body: {
      marketingConsent: consent,
      metaEventId: eventId,
      metaPixelId: '1234567890',
      metaClickIds: { fbc: 'fb.1.1796550000000.synthetic-click', fbp: 'fb.1.1796550000000.12345' },
      firstName: 'Synthetic',
      lastName: 'Example',
      email: 'registration@example.test',
      password: 'synthetic password',
      role: 'care_recipient',
      careNeeds: ['synthetic'],
    },
    ip: '192.0.2.10',
    get: () => 'QA Chromium',
  };
}

test('isolated signup QA sends one minimal conversion after account creation', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(registrationCreated);
    assert.match(url, /^https:\/\/graph\.facebook\.com\/v\d+\.0\/1234567890\/events$/);
    assert.equal(options.headers.Authorization, 'Bearer synthetic-qa-token');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    return new Response(null, { status: 200 });
  });
  assert.equal(await register(request(), {}, assert.fail), 201);
  assert.equal(fetchMock.mock.callCount(), 1);
  const body = JSON.parse(fetchMock.mock.calls[0].arguments[1].body);
  assert.equal(body.test_event_code, 'TEST123');
  assert.equal(body.data.length, 1);
  const [event] = body.data;
  assert.deepEqual(event, {
    event_name: 'CompleteRegistration',
    event_time: event.event_time,
    event_id: eventId,
    action_source: 'website',
    event_source_url: frontendOrigin,
    user_data: {
      client_user_agent: 'QA Chromium',
      client_ip_address: '192.0.2.10',
      fbc: 'fb.1.1796550000000.synthetic-click',
      fbp: 'fb.1.1796550000000.12345',
    },
  });
  assert.equal(Number.isInteger(event.event_time), true);
});

test('missing, declined, or old consent, invalid event IDs, and failed signups send nothing', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected Meta request'));
  const oldOptIn = { ...validConsent, version: 2 };
  for (const consent of [null, { ...validConsent, granted: false }, oldOptIn]) {
    assert.equal(await register(request(consent), {}, assert.fail), 201);
  }
  const invalid = request();
  invalid.body.metaEventId = 'registration@example.test';
  assert.equal(await register(invalid, {}, assert.fail), 201);
  createError = new Error('conflict');
  try {
    const next = t.mock.fn();
    await register(request(), {}, next);
    assert.equal(next.mock.calls[0].arguments[0], createError);
  } finally {
    createError = undefined;
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('browser Pixel ID must match the server Pixel ID, or be null when the browser Pixel is off', async (t) => {
  const warning = t.mock.method(console, 'warn', () => {});
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 200 }));
  for (const pixelId of ['9999999999', undefined, '']) {
    const mismatch = request();
    if (pixelId === undefined) delete mismatch.body.metaPixelId;
    else mismatch.body.metaPixelId = pixelId;
    assert.equal(await register(mismatch, {}, assert.fail), 201);
    await new Promise(setImmediate);
  }
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(warning.mock.callCount(), 3);
  assert.deepEqual(warning.mock.calls[0].arguments,
    ['Meta registration event skipped: browser Pixel ID does not match', eventId]);

  const serverOnly = request();
  serverOnly.body.metaPixelId = null;
  assert.equal(await register(serverOnly, {}, assert.fail), 201);
  await new Promise(setImmediate);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test('Meta rejection and timeout leave signup successful', async (t) => {
  const warning = t.mock.method(console, 'warn', () => {});
  const failure = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 500 }));
  assert.equal(await register(request(), {}, assert.fail), 201);
  await new Promise(setImmediate);
  assert.deepEqual(warning.mock.calls[0].arguments, ['Meta registration event rejected', 500, eventId]);
  failure.mock.mockImplementation(async () => { throw new DOMException('timeout', 'TimeoutError'); });
  assert.equal(await register(request(), {}, assert.fail), 201);
  await new Promise(setImmediate);
  assert.deepEqual(warning.mock.calls[1].arguments, ['Meta registration event delivery failed', eventId]);
});

test('out-of-environment test settings fail closed', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected Meta request'));
  const input = { browserPixelId: '1234567890', consent: validConsent, eventId, userAgent: 'QA Chromium' };
  process.env.NODE_ENV = 'production';
  try {
    await sendRegistrationConversion(input);
  } finally {
    process.env.NODE_ENV = env.NODE_ENV;
  }
  delete process.env.META_CAPI_TEST_EVENT_CODE;
  try {
    await sendRegistrationConversion(input);
  } finally {
    process.env.META_CAPI_TEST_EVENT_CODE = env.META_CAPI_TEST_EVENT_CODE;
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test.after(() => {
  for (const [key, value] of Object.entries(initialEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});
