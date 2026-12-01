'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { pickRegistrationFields } = require('./registrationFields');

// Fields an attacker might add to a sign-up request.
const SMUGGLED = {
  id: 1,
  isVerified: true,
  emailVerified: true,
  isBackgroundChecked: true,
  isActive: true,
  rating: 5,
  reviewCount: 999,
  subscriptionStatus: 'active',
  organisationId: 1,
  organisationPosition: 'Leitung',
  verificationCode: '000000',
  resetPasswordCode: '000000',
  password: 'overwrite',
  role: 'admin',
};

test('a companion sign-up keeps exactly what the form sends', () => {
  const body = {
    phone: '+491604471902', dateOfBirth: '1980-01-01', address: 'Hauptstr. 1', postalCode: '50667',
    country: 'DE', bio: 'Hallo', skills: ['shopping'], certifications: '', experienceYears: 3, occupation: null,
  };
  assert.deepEqual(pickRegistrationFields('care_giver', { ...body, ...SMUGGLED }), body);
});

test('a recipient sign-up keeps exactly what the form sends', () => {
  const body = {
    dateOfBirth: null, address: 'Hauptstr. 1', postalCode: '50667', country: 'DE',
    careNeeds: ['shopping'], emergencyContactName: 'Maria', emergencyContactPhone: '+49160',
  };
  assert.deepEqual(pickRegistrationFields('care_recipient', { ...body, ...SMUGGLED }), body);
});

test('role-specific fields do not cross over, and unknown roles get nothing', () => {
  assert.equal('skills' in pickRegistrationFields('care_recipient', { skills: ['x'] }), false);
  assert.equal('careNeeds' in pickRegistrationFields('care_giver', { careNeeds: ['x'] }), false);
  assert.deepEqual(pickRegistrationFields('admin', { phone: '1', ...SMUGGLED }), {});
  assert.deepEqual(pickRegistrationFields('care_giver', undefined), {});
});

test('inherited properties are ignored', () => {
  const body = Object.create({ isVerified: true, phone: 'inherited' });
  assert.deepEqual(pickRegistrationFields('care_giver', body), {});
});
