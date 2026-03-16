const sequelize = require('./src/config/database');
const { QueryTypes } = require('sequelize');

async function migrate() {
    try {
        console.log('--- Database Migration ---');

        // 1. Fix AuditLogs Column
        console.log('Checking AuditLogs schema...');
        const tableInfo = await sequelize.query("PRAGMA table_info(AuditLogs);", { type: QueryTypes.SELECT });
        const hasResourceId = tableInfo.some(col => col.name === 'resourceId');

        if (!hasResourceId) {
            console.log('Adding resourceId column to AuditLogs...');
            await sequelize.query("ALTER TABLE AuditLogs ADD COLUMN resourceId INTEGER;");
            console.log('✅ resourceId column added.');
        } else {
            console.log('✅ resourceId column already exists.');
        }

        // 2. Clean up crashing backup tables from failed 'alter' attempts
        console.log('Cleaning up potential backup tables...');
        await sequelize.query("DROP TABLE IF EXISTS secrets_backup;");
        await sequelize.query("DROP TABLE IF EXISTS AuditLogs_backup;");
        console.log('✅ Clean up complete.');

        console.log('--- Migration Successful ---');
        process.exit(0);
    } catch (err) {
        console.error('❌ Migration failed:', err.message);
        process.exit(1);
    }
}

migrate();
