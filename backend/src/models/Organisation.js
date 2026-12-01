const bcrypt = require('bcryptjs');

/**
 * An organisation account (care home, outpatient care service, association, recognised
 * everyday-support provider). Third account type; see docs/organisations.md.
 * Not reachable through the API while FEATURES.organisationSignup is false.
 */
module.exports = (sequelize, DataTypes) => {
  const Organisation = sequelize.define('Organisation', require('./organisationFields')(DataTypes), {
    tableName: 'organisations',
    timestamps: true,
    underscored: true,
    paranoid: true,
    hooks: {
      beforeCreate: async (organisation) => {
        if (organisation.password) {
          organisation.password = await bcrypt.hash(organisation.password, 10);
        }
      },
      beforeUpdate: async (organisation) => {
        if (organisation.changed('password')) {
          organisation.password = await bcrypt.hash(organisation.password, 10);
        }
      },
    },
  });

  Organisation.prototype.validatePassword = async function validatePassword(password) {
    return bcrypt.compare(password, this.password);
  };

  Organisation.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    delete values.password;
    delete values.verificationCode;
    delete values.verificationCodeExpiresAt;
    delete values.resetPasswordCode;
    delete values.resetPasswordCodeExpiresAt;
    delete values.deletedAt;
    return values;
  };

  Organisation.associate = (models) => {
    Organisation.hasMany(models.CareGiver, { foreignKey: 'organisationId', as: 'members' });
    Organisation.hasMany(models.OrganisationDocument, { foreignKey: 'organisationId', as: 'documents' });
    Organisation.hasMany(models.OrganisationInvitation, { foreignKey: 'organisationId', as: 'invitations' });
  };

  return Organisation;
};
