/**
 * The profile fields a person may set when signing up, per role. Everything else in the request
 * body is ignored, so nobody can register already verified, rated, or attached to an
 * organisation (mass assignment). Mirrors the payload built in
 * frontend/src/app/registrieren/page.tsx.
 */
const SHARED = ['phone', 'dateOfBirth', 'address', 'postalCode', 'city', 'country'];

const REGISTRATION_FIELDS = Object.freeze({
  care_recipient: Object.freeze([...SHARED, 'careNeeds', 'emergencyContactName', 'emergencyContactPhone']),
  care_giver: Object.freeze([...SHARED, 'bio', 'skills', 'certifications', 'experienceYears', 'occupation']),
});

const pickRegistrationFields = (role, body = {}) => {
  const allowed = REGISTRATION_FIELDS[role] || [];
  const picked = {};
  for (const field of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      picked[field] = body[field];
    }
  }
  return picked;
};

module.exports = { REGISTRATION_FIELDS, pickRegistrationFields };
