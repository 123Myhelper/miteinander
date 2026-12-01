'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const rules = require('./organisationRules');
const { FEATURES, isEnabled, requireFeature } = require('../config/features');

// Published IK numbers of large statutory health insurers.
const VALID_IKS = ['101575519', '104940005', '108310400'];

const validSignup = () => ({
  email: ' Info@Pflegedienst-Sonnenhof.de ',
  password: 'sicheres-passwort',
  name: 'Pflegedienst Sonnenhof GmbH',
  organisationType: 'outpatient_care',
  registerType: 'HRB',
  registerNumber: 'HRB 12345',
  registerCourt: 'Amtsgericht Köln',
  contactFirstName: 'Anna',
  contactLastName: 'Sommer',
  city: 'Köln',
});

test('IK numbers: check digit over digits 3–8, weights 2-1-2-1-2-1', () => {
  for (const ik of VALID_IKS) assert.equal(rules.isValidIkNumber(ik), true, ik);
  assert.equal(rules.isValidIkNumber('101 575 519'), true);
  assert.equal(rules.isValidIkNumber('101575518'), false);
  assert.equal(rules.isValidIkNumber('10157551'), false);
  assert.equal(rules.isValidIkNumber('10157551a'), false);
  assert.equal(rules.isValidIkNumber(null), false);
});

test('register numbers are normalised and the register prefix is dropped', () => {
  assert.equal(rules.normaliseRegisterNumber('HRB', 'HRB 12345'), '12345');
  assert.equal(rules.normaliseRegisterNumber('HRB', '  hrb   12345 b '), '12345 B');
  assert.equal(rules.normaliseRegisterNumber('VR', '4711'), '4711');
  assert.equal(rules.normaliseRegisterNumber('GnR', 'GnR 88'), '88');
  assert.equal(rules.normaliseRegisterNumber('HRB', 'abc'), null);
  assert.equal(rules.normaliseRegisterNumber('HRB', '12345678'), null);
  assert.equal(rules.normaliseRegisterNumber('HRB', ''), null);
});

test('documents: type comes from the first bytes, size is capped', () => {
  const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(100)]);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  assert.equal(rules.detectDocumentType(pdf), 'application/pdf');
  assert.equal(rules.detectDocumentType(png), 'image/png');
  assert.equal(rules.detectDocumentType(jpeg), 'image/jpeg');
  assert.equal(rules.detectDocumentType(Buffer.from('<html><script>')), null);
  assert.equal(rules.detectDocumentType('%PDF-'), null);

  const ok = rules.checkDocument(pdf);
  assert.equal(ok.mimeType, 'application/pdf');
  assert.equal(ok.sizeBytes, pdf.length);
  assert.match(ok.sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(rules.checkDocument(Buffer.alloc(0)), { error: 'DOCUMENT_EMPTY' });
  assert.deepEqual(rules.checkDocument(Buffer.from('MZ executable')), { error: 'DOCUMENT_TYPE' });
  const tooBig = Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(rules.MAX_DOCUMENT_BYTES)]);
  assert.deepEqual(rules.checkDocument(tooBig), { error: 'DOCUMENT_TOO_LARGE' });
});

test('invitation tokens are random and only their hash is stored', () => {
  const a = rules.createInvitationToken();
  const b = rules.createInvitationToken();
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.match(rules.hashInvitationToken(a), /^[0-9a-f]{64}$/);
  assert.equal(rules.hashInvitationToken(a), rules.hashInvitationToken(a));
  assert.notEqual(rules.hashInvitationToken(a), a);
});

test('a complete sign-up passes and is normalised', () => {
  const { values, errors } = rules.validateOrganisationSignup(validSignup());
  assert.deepEqual(errors, []);
  assert.equal(values.email, 'info@pflegedienst-sonnenhof.de');
  assert.equal(values.registerNumber, '12345');
  assert.equal(values.registerCourt, 'Amtsgericht Köln');
});

test('sign-up ignores fields outside the whitelist (no mass assignment)', () => {
  const { values, errors } = rules.validateOrganisationSignup({
    ...validSignup(),
    verificationStatus: 'verified',
    emailVerified: true,
    isActive: true,
    id: 1,
    verifiedByAdminId: 1,
  });
  assert.deepEqual(errors, []);
  for (const key of ['verificationStatus', 'emailVerified', 'isActive', 'id', 'verifiedByAdminId']) {
    assert.equal(key in values, false, key);
  }
});

test('sign-up needs a register entry or an IK number', () => {
  const body = validSignup();
  delete body.registerType;
  delete body.registerNumber;
  delete body.registerCourt;
  const fieldsOf = (input) => rules.validateOrganisationSignup(input).errors.map((e) => e.code);
  assert.deepEqual(fieldsOf(body), ['REGISTER_OR_IK_REQUIRED']);
  assert.deepEqual(fieldsOf({ ...body, ikNumber: '101575519' }), []);
  assert.deepEqual(fieldsOf({ ...body, ikNumber: '101575518' }), ['INVALID_IK_NUMBER']);
  assert.deepEqual(fieldsOf({ ...body, registerType: 'HRB', registerNumber: '123' }), ['REQUIRED']);
  assert.deepEqual(
    fieldsOf({ ...body, registerType: 'XYZ', registerNumber: '123', registerCourt: 'AG Köln' }),
    ['INVALID_REGISTER_TYPE']
  );
});

test('sign-up reports missing and invalid fields', () => {
  const { errors } = rules.validateOrganisationSignup({
    email: 'not-an-email',
    password: 'short',
    organisationType: 'hospital',
    name: 'x'.repeat(300),
    ikNumber: '101575519',
  });
  const byField = Object.fromEntries(errors.map((e) => [e.field, e.code]));
  assert.equal(byField.email, 'INVALID_EMAIL');
  assert.equal(byField.password, 'PASSWORD_LENGTH');
  assert.equal(byField.organisationType, 'INVALID_TYPE');
  assert.equal(byField.name, 'TOO_LONG');
  assert.equal(byField.contactFirstName, 'REQUIRED');
  assert.equal(byField.contactLastName, 'REQUIRED');
});

test('organisation sign-up stays switched off until it is finished', () => {
  assert.equal(FEATURES.organisationSignup, false);
  assert.equal(isEnabled('organisationSignup'), false);
  assert.equal(isEnabled('unknownFeature'), false);

  let status;
  let body;
  let nextCalled = false;
  const res = {
    status(code) { status = code; return this; },
    json(payload) { body = payload; return this; },
  };
  requireFeature('organisationSignup')({}, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(status, 404);
  assert.equal(body.error.code, 'FEATURE_DISABLED');
});
