const fs = require('fs');
const path = require('path');
const AuditLog = require('../models/AuditLog');
const { Op } = require('sequelize');

class BackupService {
    static async backupAuditLogs() {
        try {
            console.log('[BackupService] Starting audit log backup...');

            const logs = await AuditLog.findAll({
                raw: true
            });

            if (logs.length === 0) {
                console.log('[BackupService] No logs found to backup.');
                return;
            }

            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const fileName = `audit_logs_backup_${timestamp}.json`;
            const backupPath = path.join(__dirname, '../backups', fileName);

            fs.writeFileSync(backupPath, JSON.stringify(logs, null, 2));

            // [NEW] Clear logs after successful backup to "start fresh"
            await AuditLog.destroy({ where: {}, truncate: true });

            console.log(`[BackupService] Backup created and logs cleared: ${fileName}`);
            return fileName;
        } catch (error) {
            console.error('[BackupService] Backup failed:', error);
            throw error;
        }
    }
}

module.exports = BackupService;
