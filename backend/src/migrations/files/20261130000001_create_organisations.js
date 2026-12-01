'use strict';

/**
 * Migration: create_organisations
 * Created: 2026-11-30
 * Description: Third account type (docs/organisations.md). Adds three new tables
 * (organisations, organisation_documents, organisation_invitations) and two nullable
 * columns on care_givers (organisation_id, organisation_position). Additive only: no
 * existing row is changed. Safe to re-run: every step checks whether it already happened.
 * Enum values are copied here on purpose, so later edits to organisationRules.js never
 * change what this migration did.
 */

const ts = (Sequelize) => ({
  created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
  updated_at: {
    type: Sequelize.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
  },
});

const organisationRef = (Sequelize) => ({
  type: Sequelize.INTEGER,
  allowNull: false,
  references: { model: 'organisations', key: 'id' },
  onUpdate: 'CASCADE',
  onDelete: 'CASCADE',
});

const FK_NAME = 'fk_care_givers_organisation';

const tableExists = async (queryInterface, table) => {
  const tables = await queryInterface.showAllTables();
  return tables.map((t) => (typeof t === 'string' ? t : t.tableName)).includes(table);
};

module.exports = {
  up: async (queryInterface, Sequelize) => {
    if (!(await tableExists(queryInterface, 'organisations'))) {
      await queryInterface.createTable('organisations', {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
        password: { type: Sequelize.STRING(255), allowNull: false },
        email_verified: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        verification_code: { type: Sequelize.STRING(6), allowNull: true },
        verification_code_expires_at: { type: Sequelize.DATE, allowNull: true },
        reset_password_code: { type: Sequelize.STRING(6), allowNull: true },
        reset_password_code_expires_at: { type: Sequelize.DATE, allowNull: true },
        is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        last_login_at: { type: Sequelize.DATE, allowNull: true },
        name: { type: Sequelize.STRING(255), allowNull: false },
        organisation_type: {
          type: Sequelize.ENUM('care_home', 'outpatient_care', 'association', 'everyday_support'),
          allowNull: false,
        },
        register_type: { type: Sequelize.ENUM('HRA', 'HRB', 'VR', 'GnR', 'PR'), allowNull: true },
        register_number: { type: Sequelize.STRING(50), allowNull: true },
        register_court: { type: Sequelize.STRING(100), allowNull: true },
        ik_number: { type: Sequelize.STRING(9), allowNull: true },
        website: { type: Sequelize.STRING(255), allowNull: true },
        description: { type: Sequelize.TEXT, allowNull: true },
        logo_url: { type: Sequelize.TEXT('long'), allowNull: true },
        contact_first_name: { type: Sequelize.STRING(100), allowNull: false },
        contact_last_name: { type: Sequelize.STRING(100), allowNull: false },
        contact_position: { type: Sequelize.STRING(100), allowNull: true },
        phone: { type: Sequelize.STRING(20), allowNull: true },
        address: { type: Sequelize.TEXT, allowNull: true },
        postal_code: { type: Sequelize.STRING(20), allowNull: true },
        city: { type: Sequelize.STRING(100), allowNull: true },
        country: { type: Sequelize.STRING(100), allowNull: true },
        verification_status: {
          type: Sequelize.ENUM('pending', 'verified', 'rejected'),
          allowNull: false,
          defaultValue: 'pending',
        },
        verification_note: { type: Sequelize.TEXT, allowNull: true },
        verified_at: { type: Sequelize.DATE, allowNull: true },
        verified_by_admin_id: { type: Sequelize.INTEGER, allowNull: true },
        ...ts(Sequelize),
        deleted_at: { type: Sequelize.DATE, allowNull: true },
      });
      await queryInterface.addIndex('organisations', ['verification_status'], {
        name: 'idx_organisations_verification_status',
      });
    }

    if (!(await tableExists(queryInterface, 'organisation_documents'))) {
      await queryInterface.createTable('organisation_documents', {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        organisation_id: organisationRef(Sequelize),
        kind: {
          type: Sequelize.ENUM('register_extract', 'recognition_letter', 'care_contract', 'other'),
          allowNull: false,
        },
        file_name: { type: Sequelize.STRING(255), allowNull: false },
        mime_type: { type: Sequelize.STRING(100), allowNull: false },
        size_bytes: { type: Sequelize.INTEGER, allowNull: false },
        sha256: { type: Sequelize.CHAR(64), allowNull: false },
        content: { type: Sequelize.BLOB('medium'), allowNull: false },
        ...ts(Sequelize),
      });
    }

    if (!(await tableExists(queryInterface, 'organisation_invitations'))) {
      await queryInterface.createTable('organisation_invitations', {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        organisation_id: organisationRef(Sequelize),
        email: { type: Sequelize.STRING(255), allowNull: false },
        position: { type: Sequelize.STRING(100), allowNull: true },
        token_hash: { type: Sequelize.CHAR(64), allowNull: false, unique: true },
        expires_at: { type: Sequelize.DATE, allowNull: false },
        accepted_at: { type: Sequelize.DATE, allowNull: true },
        revoked_at: { type: Sequelize.DATE, allowNull: true },
        ...ts(Sequelize),
      });
      await queryInterface.addIndex('organisation_invitations', ['email'], {
        name: 'idx_organisation_invitations_email',
      });
    }

    const careGivers = await queryInterface.describeTable('care_givers');
    if (!careGivers.organisation_id) {
      await queryInterface.addColumn('care_givers', 'organisation_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: null,
      });
      await queryInterface.addConstraint('care_givers', {
        fields: ['organisation_id'],
        type: 'foreign key',
        name: FK_NAME,
        references: { table: 'organisations', field: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      });
    }
    if (!careGivers.organisation_position) {
      await queryInterface.addColumn('care_givers', 'organisation_position', {
        type: Sequelize.STRING(100),
        allowNull: true,
        defaultValue: null,
      });
    }
  },

  down: async (queryInterface) => {
    const careGivers = await queryInterface.describeTable('care_givers');
    if (careGivers.organisation_position) {
      await queryInterface.removeColumn('care_givers', 'organisation_position');
    }
    if (careGivers.organisation_id) {
      await queryInterface.removeConstraint('care_givers', FK_NAME);
      // MySQL keeps the index the foreign key created; removing the column drops it too.
      await queryInterface.removeColumn('care_givers', 'organisation_id');
    }
    await queryInterface.dropTable('organisation_invitations');
    await queryInterface.dropTable('organisation_documents');
    await queryInterface.dropTable('organisations');
  },
};
