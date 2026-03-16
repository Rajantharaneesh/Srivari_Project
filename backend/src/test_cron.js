const startCronJobs = require('./cronJobs');
const sequelize = require('./config/database');
const Secret = require('./models/Secret');
const AuditLog = require('./models/AuditLog');

(async () => {
    try {
        await sequelize.authenticate();
        await sequelize.sync();
        console.log("DB Hooked. Testing Hash generator directly...");

        startCronJobs();

        // Wait 3 seconds then check Audit DB for the new hash
        setTimeout(async () => {
            const logs = await AuditLog.findAll({
                where: { action: 'DAILY_VAULT_INTEGRITY_HASH' },
                order: [['createdAt', 'DESC']],
                limit: 1
            });
            if (logs.length > 0) {
                console.log("✅ CRON HASH FOUND IN DB!", logs[0].hash);
            } else {
                console.log("❌ CRON HASH MISSING FROM DB. FAILED.");
            }
            process.exit(0);
        }, 3000);

    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
