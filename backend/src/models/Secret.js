const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Secret = sequelize.define('Secret', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    type: {
        type: DataTypes.STRING, // 'DB2_HASH', 'DB_PASSWORD', 'API_KEY'
        allowNull: false,
    },
    encryptedValue: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    iv: {
        type: DataTypes.STRING, // Nullable for Hashes
        allowNull: true,
    },
    authTag: {
        type: DataTypes.STRING, // Store AuthTag separately
        allowNull: true,
    },
    keyVersion: {
        type: DataTypes.INTEGER, // Track which key encrypted this
        allowNull: true,
    },
    expiresAt: {
        type: DataTypes.DATE, // Time-bound secrets
        allowNull: true,
    },
    ownerId: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
}, {
    timestamps: true,
    tableName: 'secrets'
});

module.exports = Secret;
