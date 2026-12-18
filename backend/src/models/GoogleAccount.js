module.exports = (sequelize, DataTypes) => sequelize.define('GoogleAccount', {
  subject: { type: DataTypes.STRING(255), primaryKey: true },
  role: { type: DataTypes.ENUM('care_giver', 'care_recipient'), allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
}, { tableName: 'google_accounts', timestamps: false });
