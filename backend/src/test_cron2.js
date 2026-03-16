const sequelize = require('./config/database');
const Secret = require('./models/Secret');
const AuditLog = require('./models/AuditLog');
const crypto = require('crypto');

(async () => {
    try {
        await sequelize.authenticate();
        await sequelize.sync();
        console.log("DB Hooked. Testing Hash generator directly...");

        const secrets = await Secret.findAll({
            attributes: ['id', 'name', 'encryptedValue', 'iv']
        });

        const vaultSignaturePayload = JSON.stringify(secrets.map(s => ({
            id: s.id,
            n: s.name,
            v: s.encryptedValue,
            i: s.iv
        })));

        const currentHash = crypto.createHash('sha256').update(vaultSignaturePayload).digest('hex');

        const lastLog = await AuditLog.findOne({
            order: [['createdAt', 'DESC']]
        });
        const previousHash = lastLog ? lastLog.hash : 'GENESIS_HASH';

        await AuditLog.create({
            userId: null,
            action: 'DAILY_VAULT_INTEGRITY_HASH',
            details: `Nightly vault state integrity hashed. Scanned ${secrets.length} secrets.`,
            ipAddress: '127.0.0.1',
            previousHash: previousHash,
            hash: currentHash
        });

        console.log(`✅ [CRON] Daily Secret Integrity Hash computed: ${currentHash}`);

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
        }, 1000);

    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
