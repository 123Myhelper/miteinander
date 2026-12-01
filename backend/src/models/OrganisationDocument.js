const { DOCUMENT_KINDS } = require('../utils/organisationRules');

/**
 * A proof document an organisation uploaded (register extract, § 45a recognition letter,
 * care contract). Only admins may read `content`. Kept out of `organisations` so account
 * queries stay small and the files can move to object storage later.
 */
module.exports = (sequelize, DataTypes) => {
  const OrganisationDocument = sequelize.define('OrganisationDocument', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    organisationId: { type: DataTypes.INTEGER, allowNull: false, field: 'organisation_id' },
    kind: { type: DataTypes.ENUM(...DOCUMENT_KINDS), allowNull: false },
    fileName: { type: DataTypes.STRING(255), allowNull: false, field: 'file_name' },
    mimeType: { type: DataTypes.STRING(100), allowNull: false, field: 'mime_type' },
    sizeBytes: { type: DataTypes.INTEGER, allowNull: false, field: 'size_bytes' },
    sha256: { type: DataTypes.CHAR(64), allowNull: false },
    content: { type: DataTypes.BLOB('medium'), allowNull: false },
  }, {
    tableName: 'organisation_documents',
    timestamps: true,
    underscored: true,
    // Never load the file itself unless a query asks for it explicitly.
    defaultScope: { attributes: { exclude: ['content'] } },
    // OrganisationDocument.scope('withContent') replaces the default scope, so every column loads.
    scopes: { withContent: {} },
  });

  OrganisationDocument.associate = (models) => {
    OrganisationDocument.belongsTo(models.Organisation, { foreignKey: 'organisationId', as: 'organisation' });
  };

  return OrganisationDocument;
};
