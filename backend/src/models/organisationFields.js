// Field definitions for the Organisation model (kept apart so the model file stays short).
// Allowed values live in src/utils/organisationRules.js; see docs/organisations.md.
const {
  ORGANISATION_TYPES,
  REGISTER_TYPES,
  VERIFICATION_STATUSES,
} = require('../utils/organisationRules');

const str = (DataTypes, length, field, allowNull = true) => ({
  type: DataTypes.STRING(length),
  allowNull,
  ...(field ? { field } : {}),
});

module.exports = (DataTypes) => ({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },

  // Sign-in (the organisation's responsible contact)
  email: { type: DataTypes.STRING(255), allowNull: false, unique: true, validate: { isEmail: true } },
  password: str(DataTypes, 255, null, false),
  emailVerified: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'email_verified' },
  verificationCode: str(DataTypes, 6, 'verification_code'),
  verificationCodeExpiresAt: { type: DataTypes.DATE, allowNull: true, field: 'verification_code_expires_at' },
  resetPasswordCode: str(DataTypes, 6, 'reset_password_code'),
  resetPasswordCodeExpiresAt: { type: DataTypes.DATE, allowNull: true, field: 'reset_password_code_expires_at' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
  lastLoginAt: { type: DataTypes.DATE, allowNull: true, field: 'last_login_at' },

  // The organisation
  name: str(DataTypes, 255, null, false),
  organisationType: {
    type: DataTypes.ENUM(...ORGANISATION_TYPES),
    allowNull: false,
    field: 'organisation_type',
  },
  registerType: { type: DataTypes.ENUM(...REGISTER_TYPES), allowNull: true, field: 'register_type' },
  registerNumber: str(DataTypes, 50, 'register_number'),
  registerCourt: str(DataTypes, 100, 'register_court'),
  ikNumber: str(DataTypes, 9, 'ik_number'),
  website: str(DataTypes, 255),
  description: { type: DataTypes.TEXT, allowNull: true },
  logoUrl: { type: DataTypes.TEXT('long'), allowNull: true, field: 'logo_url' },

  // Contact person
  contactFirstName: str(DataTypes, 100, 'contact_first_name', false),
  contactLastName: str(DataTypes, 100, 'contact_last_name', false),
  contactPosition: str(DataTypes, 100, 'contact_position'),
  phone: str(DataTypes, 20),

  // Address
  address: { type: DataTypes.TEXT, allowNull: true },
  postalCode: str(DataTypes, 20, 'postal_code'),
  city: str(DataTypes, 100),
  country: str(DataTypes, 100),

  // Review by an admin
  verificationStatus: {
    type: DataTypes.ENUM(...VERIFICATION_STATUSES),
    allowNull: false,
    defaultValue: 'pending',
    field: 'verification_status',
  },
  verificationNote: { type: DataTypes.TEXT, allowNull: true, field: 'verification_note' },
  verifiedAt: { type: DataTypes.DATE, allowNull: true, field: 'verified_at' },
  verifiedByAdminId: { type: DataTypes.INTEGER, allowNull: true, field: 'verified_by_admin_id' },

  deletedAt: { type: DataTypes.DATE, allowNull: true, field: 'deleted_at' },
});
