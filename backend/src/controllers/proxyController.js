const axios = require('axios');
const Secret = require('../models/Secret');
const AuditLog = require('../models/AuditLog');
const CryptoService = require('../services/CryptoService');

/**
 * Proxy Controller
 * Allows developers to execute external API calls using stored secrets
 * without ever seeing the raw secret value in the frontend.
 */
exports.executeProxyRequest = async (req, res) => {
    try {
        const { secretId, targetUrl, method = 'POST', headers = {}, body = {} } = req.body;

        if (!secretId || !targetUrl) {
            return res.status(400).json({ error: 'secretId and targetUrl are required.' });
        }

        // 1. Fetch and Decrypt the secret internally
        const secret = await Secret.findByPk(secretId);
        if (!secret) return res.status(404).json({ error: 'Secret not found.' });

        const decryptedKey = CryptoService.decrypt(
            secret.encryptedValue,
            secret.iv,
            secret.authTag,
            secret.keyVersion
        ).trim();

        // 2. Prepare the request (injecting the secret)
        // Common pattern: Inject as Authorization header, body key, or Query Param
        // For flexibility, we'll allow a placeholder in URL, headers, or body: {{SECRET_VALUE}}

        // v2 Update: Use raw key injection (encoding can break some Google API keys)
        // and add explicit logging to help the user debug.
        const finalUrl = targetUrl.replace(/\{\{SECRET_VALUE\}\}/g, decryptedKey);
        let finalHeaders = { ...headers };
        let finalBody = { ...body };

        const injectSecret = (obj, isHeader = false) => {
            // Escape the secret for JSON characters (especially newlines for SSH keys)
            let escapedSecret = JSON.stringify(decryptedKey).slice(1, -1);
            if (isHeader) {
                // For headers, literal control characters (like newlines) are forbidden by Node.js.
                // We double-escape them so that JSON.parse returns the escaped string (e.g. "\n") 
                // instead of the literal control character.
                escapedSecret = escapedSecret.replace(/\\n/g, '\\\\n')
                    .replace(/\\r/g, '\\\\r')
                    .replace(/\\t/g, '\\\\t');
            }
            const str = JSON.stringify(obj).replace(/\{\{SECRET_VALUE\}\}/g, escapedSecret);
            return JSON.parse(str);
        };

        finalHeaders = injectSecret(finalHeaders, true);
        finalBody = injectSecret(finalBody, false);

        // 3. Execute external call
        console.log(`[DEBUG PROXY v2] Method: ${method}, URL: ${finalUrl.split('?')[0]}...`);
        console.log(`[DEBUG PROXY v2] Secret Name: ${secret.name}`);

        const response = await axios({
            url: finalUrl,
            method: method,
            headers: finalHeaders,
            data: method !== 'GET' ? finalBody : undefined,
            timeout: 15000 // Increased timeout to 15s
        });

        // 4. Audit the usage
        await AuditLog.create({
            userId: req.user.id,
            action: 'PROXY_EXECUTE',
            details: `Used secret ${secret.name} via Backend Proxy to ${targetUrl}`,
            resourceId: secret.id,
            ipAddress: req.ip
        });

        // 5. Return response to developer (Secret remains hidden)
        res.json({
            status: response.status,
            data: response.data,
            headers: response.headers
        });

    } catch (error) {
        const status = error.response?.status || 500;
        const errorData = error.response?.data || { message: error.message };

        console.error(`[Proxy Error] ${status} - ${JSON.stringify(errorData)}`);

        // Log the failure in Audit Logs
        await AuditLog.create({
            userId: req.user.id,
            action: 'PROXY_FAILURE',
            details: `Failed proxy attempt to ${req.body.targetUrl}: ${status} ${error.message}`,
            ipAddress: req.ip
        });

        res.status(status).json({
            error: error.message,
            status: status,
            details: errorData
        });
    }
};

/**
 * Log Console Access
 * Audits every time a user with a technical role enters the Dev Console
 */
exports.logConsoleAccess = async (req, res) => {
    try {
        await AuditLog.create({
            userId: req.user.id,
            action: 'DEV_CONSOLE_ACCESS',
            details: `User ${req.user.username} (Role: ${req.user.role}) accessed the Developer Console`,
            ipAddress: req.ip
        });
        res.json({ success: true });
    } catch (error) {
        console.error('Failed to log console access:', error);
        res.status(500).json({ error: 'Failed to log access' });
    }
};
