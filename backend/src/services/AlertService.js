const fs = require('fs');
const path = require('path');

const ALERT_LOG_PATH = path.join(__dirname, '../../ALERT.log');

class AlertService {
    static async sendAlert(subject, message, severity = 'HIGH') {
        const timestamp = new Date().toISOString();
        const alertEntry = `[${timestamp}] [${severity}] [${subject}] ${message}\n`;

        console.error(`🚨 ALERT SENT: ${subject} - ${message}`);

        try {
            await fs.promises.appendFile(ALERT_LOG_PATH, alertEntry);
        } catch (err) {
            console.error('Failed to write to alert log:', err);
        }

        // In real world: Send Email (SendGrid) or Slack Webhook here
    }
}

module.exports = AlertService;
