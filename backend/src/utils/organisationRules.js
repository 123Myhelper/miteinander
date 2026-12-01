/**
 * Rules for organisation accounts (docs/organisations.md): allowed values, the IK check digit,
 * register numbers, proof-document checks and sign-up validation. Pure functions, no database,
 * so they are unit-tested in organisationRules.test.js.
 */
const crypto = require('crypto');

const ORGANISATION_TYPES = Object.freeze(['care_home', 'outpatient_care', 'association', 'everyday_support']);
// Handels-, Vereins-, Genossenschafts- and Partnerschaftsregister.
const REGISTER_TYPES = Object.freeze(['HRA', 'HRB', 'VR', 'GnR', 'PR']);
const VERIFICATION_STATUSES = Object.freeze(['pending', 'verified', 'rejected']);
const DOCUMENT_KINDS = Object.freeze(['register_extract', 'recognition_letter', 'care_contract', 'other']);

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const DOCUMENT_MIME_TYPES = Object.freeze(['application/pdf', 'image/jpeg', 'image/png']);
const INVITATION_TTL_DAYS = 14;

/**
 * Institutionskennzeichen: 9 digits. Digits 3–8 are weighted 2,1,2,1,2,1; two-digit products
 * count as their digit sum; the total modulo 10 must equal digit 9.
 */
const isValidIkNumber = (value) => {
  const ik = String(value ?? '').replace(/\s+/g, '');
  if (!/^\d{9}$/.test(ik)) return false;
  let sum = 0;
  for (let i = 2; i <= 7; i += 1) {
    const product = Number(ik[i]) * (i % 2 === 0 ? 2 : 1);
    sum += product > 9 ? product - 9 : product;
  }
  return sum % 10 === Number(ik[8]);
};

/**
 * Normalises a register number such as "HRB 12345 B" or "12345b" to "12345 B".
 * A leading register type matching `registerType` is dropped. Returns null when the
 * number does not look like a register number (1–7 digits, optional 1–2 letter suffix).
 */
const normaliseRegisterNumber = (registerType, value) => {
  let text = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (registerType && text.toUpperCase().startsWith(registerType.toUpperCase())) {
    text = text.slice(registerType.length).trim();
  }
  const match = /^(\d{1,7})\s?([A-Za-z]{1,2})?$/.exec(text);
  if (!match) return null;
  return match[2] ? `${match[1]} ${match[2].toUpperCase()}` : match[1];
};

/** Detects PDF, PNG or JPEG from a file's first bytes (never trust the name or the browser). */
const detectDocumentType = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;
  if (buffer.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  return null;
};

/**
 * Checks an uploaded proof document. Returns { mimeType, sizeBytes, sha256 } or { error }.
 */
const checkDocument = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return { error: 'DOCUMENT_EMPTY' };
  if (buffer.length > MAX_DOCUMENT_BYTES) return { error: 'DOCUMENT_TOO_LARGE' };
  const mimeType = detectDocumentType(buffer);
  if (!mimeType) return { error: 'DOCUMENT_TYPE' };
  return {
    mimeType,
    sizeBytes: buffer.length,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
  };
};

const createInvitationToken = () => crypto.randomBytes(32).toString('base64url');
const hashInvitationToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// Text fields an organisation may set at sign-up, with their column lengths.
const TEXT_FIELDS = {
  name: 255,
  registerCourt: 100,
  website: 255,
  description: 5000,
  contactFirstName: 100,
  contactLastName: 100,
  contactPosition: 100,
  phone: 20,
  address: 500,
  postalCode: 20,
  city: 100,
  country: 100,
};
const REQUIRED_TEXT = ['name', 'contactFirstName', 'contactLastName'];

/**
 * Validates an organisation sign-up body. Only whitelisted fields are copied into `values`,
 * so a request can never set verification status, email verification or ids.
 * Returns { values, errors }, where each error is { field, code }.
 */
const validateOrganisationSignup = (body = {}) => {
  const errors = [];
  const values = {};
  const fail = (field, code) => errors.push({ field, code });

  const email = String(body.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) fail('email', 'INVALID_EMAIL');
  else values.email = email;

  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 8 || password.length > 128) fail('password', 'PASSWORD_LENGTH');
  else values.password = password;

  for (const [field, max] of Object.entries(TEXT_FIELDS)) {
    const raw = body[field];
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) {
      if (REQUIRED_TEXT.includes(field)) fail(field, 'REQUIRED');
      continue;
    }
    if (text.length > max) fail(field, 'TOO_LONG');
    else values[field] = text;
  }

  if (!ORGANISATION_TYPES.includes(body.organisationType)) fail('organisationType', 'INVALID_TYPE');
  else values.organisationType = body.organisationType;

  const hasRegister = Boolean(body.registerType || body.registerNumber);
  if (hasRegister) {
    if (!REGISTER_TYPES.includes(body.registerType)) fail('registerType', 'INVALID_REGISTER_TYPE');
    else {
      values.registerType = body.registerType;
      const number = normaliseRegisterNumber(body.registerType, body.registerNumber);
      if (!number) fail('registerNumber', 'INVALID_REGISTER_NUMBER');
      else values.registerNumber = number;
    }
    if (!values.registerCourt) fail('registerCourt', 'REQUIRED');
  }

  const ik = String(body.ikNumber ?? '').replace(/\s+/g, '');
  if (ik) {
    if (!isValidIkNumber(ik)) fail('ikNumber', 'INVALID_IK_NUMBER');
    else values.ikNumber = ik;
  }

  if (!hasRegister && !ik) fail('registerNumber', 'REGISTER_OR_IK_REQUIRED');

  return { values, errors };
};

module.exports = {
  ORGANISATION_TYPES,
  REGISTER_TYPES,
  VERIFICATION_STATUSES,
  DOCUMENT_KINDS,
  MAX_DOCUMENT_BYTES,
  DOCUMENT_MIME_TYPES,
  INVITATION_TTL_DAYS,
  isValidIkNumber,
  normaliseRegisterNumber,
  detectDocumentType,
  checkDocument,
  createInvitationToken,
  hashInvitationToken,
  validateOrganisationSignup,
};
