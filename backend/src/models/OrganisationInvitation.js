/**
 * An organisation's invitation to a companion. Only the SHA-256 of the emailed token is
 * stored (see hashInvitationToken in src/utils/organisationRules.js).
 */
module.exports = (sequelize, DataTypes) => {
  const OrganisationInvitation = sequelize.define('OrganisationInvitation', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    organisationId: { type: DataTypes.INTEGER, allowNull: false, field: 'organisation_id' },
    email: { type: DataTypes.STRING(255), allowNull: false, validate: { isEmail: true } },
    position: { type: DataTypes.STRING(100), allowNull: true },
    tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: 'token_hash' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    acceptedAt: { type: DataTypes.DATE, allowNull: true, field: 'accepted_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' },
  }, {
    tableName: 'organisation_invitations',
    timestamps: true,
    underscored: true,
  });

  OrganisationInvitation.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    delete values.tokenHash;
    return values;
  };

  OrganisationInvitation.associate = (models) => {
    OrganisationInvitation.belongsTo(models.Organisation, { foreignKey: 'organisationId', as: 'organisation' });
  };

  return OrganisationInvitation;
};
