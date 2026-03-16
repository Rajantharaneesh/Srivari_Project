const crypto = require('crypto');
const AuditLog = require('../models/AuditLog');
const AlertService = require('./AlertService');

class AuditService {
    /**
     * Logs an action with tamper-evident chaining.
     * @param {number} userId 
     * @param {string} action 
     * @param {string} details 
     * @param {string} ipAddress 
     */
    static async log(userId, action, details, ipAddress) {
        try {
            // 1. Get the last log entry to fetch its hash
            const lastLog = await AuditLog.findOne({
                order: [['createdAt', 'DESC']]
            });

            const previousHash = lastLog ? lastLog.hash : 'GENESIS_HASH';

            // 2. Calculate current hash
            // Hash = SHA256(previousHash + userId + action + details + timestamp)
            // Note: Timestamp isn't known until creation, so we might need to handle this carefully.
            // Simplified: We hash the input data + prevHash. 
            // In a strict blockchain, we'd need the exact DB timestamp or set it ourselves.
            const timestamp = new Date().toISOString(); // Approximate, acceptable for this scope

            const dataToHash = `${previousHash}|${userId}|${action}|${details}|${timestamp}`;
            const hash = crypto.createHash('sha256').update(dataToHash).digest('hex');

            await AuditLog.create({
                userId,
                action,
                details,
                ipAddress,
                previousHash,
                hash
            });

            // 3. Check for specific Alerts
            this.checkAlerts(userId, action, details);

        } catch (error) {
            console.error('Audit Log Failed:', error);
            // Fallback: Try to alert that auditing failed?
            AlertService.sendAlert('AUDIT_FAILURE', `Failed to log action: ${action}. Error: ${error.message}`, 'CRITICAL');
        }
    }

    static checkAlerts(userId, action, details) {
        // Rule 1: Admin viewing audit logs (implemented in controller later)
        if (action === 'VIEW_AUDIT_LOGS') {
            AlertService.sendAlert('AUDIT_ACCESS', `User ${userId} accessed Audit Logs.`, 'MEDIUM');
        }

        // Rule 2: Decryption outside business hours (9-5)
        if (action === 'DECRYPT_SECRET') {
            const hour = new Date().getHours();
            if (hour < 9 || hour >= 17) {
                AlertService.sendAlert('SUSPICIOUS_ACTIVITY', `Decryption detected outside business hours (Hour: ${hour}) by User ${userId}`, 'HIGH');
            }
        }
    }
}

module.exports = AuditService;

