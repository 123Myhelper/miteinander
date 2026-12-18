const assert = require('node:assert/strict');
const { test } = require('node:test');
const models = require('../models');
const { allowGoogle, googleComplete } = require('./authGoogle');
const { seal } = require('../utils/googleOidc');

const settings = { frontendOrigin: 'https://example.test', cookieSecret: 'synthetic-cookie-key-for-local-test', secure: true };
const claims = { subject: 'synthetic-subject', email: 'synthetic@gmail.com', firstName: 'Test', lastName: 'User' };
const member = { ...claims, id: 5, isActive: true, emailVerified: true, update: async () => {} };

function request(body, origin = settings.frontendOrigin) {
  return {
    headers: { cookie: 'myhelper_google_account=' + seal(settings, 'account', claims) },
    body, get: name => name === 'Origin' ? origin : null,
    is: mediaType => mediaType === 'application/json',
  };
}

function response() {
  return {
    locals: { google: settings },
    set() {},
    clearCookie() {},
    status(status) { this.statusCode = status; return this; },
    json(payload) { this.payload = payload; return this; },
  };
}

test('disabled Google routes return unavailable', () => {
  const savedFlag = process.env.GOOGLE_SIGN_IN_ENABLED;
  delete process.env.GOOGLE_SIGN_IN_ENABLED;
  try {
    const res = response();
    allowGoogle({}, res, () => assert.fail('Google must stay disabled'));
    assert.equal(res.statusCode, 404);
    assert.equal(res.payload.error.code, 'GOOGLE_DISABLED');
  } finally {
    if (savedFlag !== undefined) process.env.GOOGLE_SIGN_IN_ENABLED = savedFlag;
  }
});

test('registration completion rejects a foreign origin before touching the database', async () => {
  const res = response();
  await googleComplete(request({ role: 'care_giver', terms: true }, 'https://other.example.test'), res);
  assert.equal(res.statusCode, 403);
});

test('Google onboarding creates a private profile and counts only the first registration', async t => {
  let link;
  t.mock.method(models.sequelize, 'transaction', async run => run({ synthetic: true }));
  t.mock.method(models.GoogleAccount, 'findByPk', async subject => {
    assert.equal(subject, claims.subject);
    return link;
  });
  t.mock.method(models.GoogleAccount, 'create', async data => { link = data; });
  for (const model of [models.Admin, models.Support, models.CareGiver, models.CareRecipient, models.Organisation]) {
    t.mock.method(model, 'findOne', async () => null);
  }
  t.mock.method(models.CareGiver, 'findByPk', async () => member);
  const create = t.mock.method(models.CareGiver, 'create', async (data, options) => {
    assert.equal(data.discoverable, false);
    assert.equal(data.emailVerified, true);
    assert.ok(options.transaction.synthetic);
    return member;
  });

  const first = response();
  await googleComplete(request({ role: 'care_giver', terms: true }), first);
  assert.equal(first.payload.data.registrationCompleted, true);
  assert.equal(first.payload.data.role, 'care_giver');
  assert.equal(link.userId, member.id);

  const returning = response();
  await googleComplete(request({}), returning);
  assert.equal(returning.payload.data.registrationCompleted, false);
  assert.equal(create.mock.callCount(), 1);
});

test('an existing email does not link a password account to Google', async t => {
  t.mock.method(models.sequelize, 'transaction', async run => run({}));
  t.mock.method(models.GoogleAccount, 'findByPk', async () => null);
  t.mock.method(models.Admin, 'findOne', async () => null);
  t.mock.method(models.Support, 'findOne', async () => null);
  t.mock.method(models.CareGiver, 'findOne', async () => ({ id: 1 }));
  const res = response();
  await googleComplete(request({ role: 'care_recipient', terms: true }), res);
  assert.equal(res.statusCode, 409);
  assert.equal(res.payload.error.code, 'GOOGLE_EXISTING_EMAIL');
});
