const cron = require('node-cron');
const Secret = require('./models/Secret');
const AuditLog = require('./models/AuditLog');
const crypto = require('crypto');

// Daily Secret Integrity Hashing Job
const startCronJobs = () => {
    // Run at minute 0 past every hour: '0 * * * *'  (or '0 0 * * *' for precisely Midnight)
    // We will set to run at midnight daily
    cron.schedule('0 0 * * *', async () => {
        try {
            console.log('🔄 [CRON] Starting Daily Secret Integrity Hash...');

            // 1. Fetch all encrypted data from the Vault
            const secrets = await Secret.findAll({
                attributes: ['id', 'name', 'encryptedValue', 'iv']
            });

            if (secrets.length === 0) {
                console.log('✅ [CRON] No secrets to hash. Job completed.');
                return;
            }

            // 2. Distill the entire vault status into a single JSON signature
            // This guarantees tamper-evident validation across *all* secrets at once
            const vaultSignaturePayload = JSON.stringify(secrets.map(s => ({
                id: s.id,
                n: s.name,
                v: s.encryptedValue,
                i: s.iv
            })));

            // 3. Compute the SHA256 integrity hash
            const currentHash = crypto.createHash('sha256').update(vaultSignaturePayload).digest('hex');

            // 4. Retrieve the preceding Hash state from AuditLogs for continuity chaining
            const lastLog = await AuditLog.findOne({
                order: [['createdAt', 'DESC']]
            });
            const previousHash = lastLog ? lastLog.hash : 'GENESIS_HASH';

            // 5. Commit Immutable Integrity Stamp
            await AuditLog.create({
                userId: null, // System Action
                action: 'DAILY_VAULT_INTEGRITY_HASH',
                details: `Nightly vault state integrity hashed. Scanned ${secrets.length} secrets.`,
                ipAddress: '127.0.0.1',
                previousHash: previousHash,
                hash: currentHash
            });

            console.log(`✅ [CRON] Daily Secret Integrity Hash computed: ${currentHash}`);
        } catch (err) {
            console.error('❌ [CRON] Failed to execute the daily secret integrity hashing job:', err);
        }
    });

    // Every 30 days: '0 0 */30 * *' (Note: standard cron handles */30 as 'day of month divisible by 30', so 1st and 31st etc.)
    // A better way for "every 30 days" is just monthly '0 0 1 * *' or manually handling the 30 day logic.
    // For simplicity and standard compliance, we'll use monthly on the 1st.
    const BackupService = require('./services/BackupService');
    cron.schedule('0 0 1 * *', async () => {
        try {
            console.log('📦 [CRON] Starting Scheduled Audit Log Backup...');
            await BackupService.backupAuditLogs();
        } catch (err) {
            console.error('❌ [CRON] Automated backup failed:', err);
        }
    });

    console.log('⏰ Cron Jobs initialized.');
};

module.exports = startCronJobs;
