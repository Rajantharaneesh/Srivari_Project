const fs = require('fs');
const path = require('path');
const AuditLog = require('./src/models/AuditLog');
const BackupService = require('./src/services/BackupService');

async function testBackup() {
    console.log('--- 🚀 Audit Log Backup Test ---');
    try {
        console.log('DEBUG: Checking AuditLog model...');
        const count = await AuditLog.count();
        console.log(`DEBUG: Found ${count} logs in database.`);

        console.log('DEBUG: Calling BackupService.backupAuditLogs()...');
        // Ensure the backups directory exists at the expected location relative to the service
        const serviceBackupDir = path.join(__dirname, 'src', 'backups');
        if (!fs.existsSync(serviceBackupDir)) {
            console.log(`DEBUG: Creating missing directory: ${serviceBackupDir}`);
            fs.mkdirSync(serviceBackupDir, { recursive: true });
        }

        const fileName = await BackupService.backupAuditLogs();
        console.log('✅ BACKUP_CREATED:', fileName);

        if (fileName) {
            const backupPath = path.join(serviceBackupDir, fileName);
            if (fs.existsSync(backupPath)) {
                console.log(`📂 VERIFIED: Backup exists at ${backupPath}`);
            } else {
                console.log(`❌ ERROR: Backup file not found at ${backupPath}`);
            }
        }
    } catch (err) {
        console.error('❌ FATAL_ERROR:', err.message);
        console.error(err.stack);
    } finally {
        console.log('DEBUG: Test complete. Exiting...');
        process.exit(0);
    }
}

testBackup();
