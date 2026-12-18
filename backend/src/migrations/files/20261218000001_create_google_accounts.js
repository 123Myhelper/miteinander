'use strict';

const memberTables = ['care_givers', 'care_recipients'];

module.exports = {
  async up(queryInterface, Sequelize) {
    for (const table of memberTables) {
      const fields = await queryInterface.describeTable(table);
      if (!fields.discoverable) {
        await queryInterface.addColumn(table, 'discoverable', {
          type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true,
        });
      }
    }
    const tables = await queryInterface.showAllTables();
    if (!tables.includes('google_accounts')) {
      await queryInterface.createTable('google_accounts', {
        subject: { type: Sequelize.STRING(255), primaryKey: true },
        role: { type: Sequelize.ENUM('care_giver', 'care_recipient'), allowNull: false },
        user_id: { type: Sequelize.INTEGER, allowNull: false },
      });
    }
  },

  async down(queryInterface) {
    // Removing discoverable would expose incomplete profiles.
    const [accounts] = await queryInterface.sequelize.query('SELECT COUNT(*) AS count FROM google_accounts');
    if (Number(accounts[0].count) > 0) throw new Error('Cannot remove Google account data while accounts exist.');
    await queryInterface.dropTable('google_accounts');
    for (const table of memberTables) {
      await queryInterface.removeColumn(table, 'discoverable');
    }
  },
};
