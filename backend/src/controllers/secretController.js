const Secret = require('../models/Secret');
const AuditLog = require('../models/AuditLog');
const CryptoService = require('../services/CryptoService');
const AuditService = require('../services/AuditService');

exports.createSecret = async (req, res) => {
    try {
        const { name, type, value, description, expiresAt } = req.body;

        // Encrypt: Result contains { encryptedValue, iv, authTag, keyVersion }
        const encryptedData = CryptoService.encrypt(value);

        // Clear plaintext 'value' immediately from memory if possible, 
        // though JS GC is non-deterministic.
        // We assume 'value' goes out of scope.

        const secret = await Secret.create({
            name,
            type,
            encryptedValue: encryptedData.encryptedValue,
            iv: encryptedData.iv,
            authTag: encryptedData.authTag,
            keyVersion: encryptedData.keyVersion,
            expiresAt: expiresAt || null, // Optional expiry
            description,
            ownerId: req.user.id
        });

        await AuditLog.create({
            userId: req.user.id,
            action: 'ENCRYPT',
            details: `Created secret ${name}`,
            resourceId: secret.id,
            ipAddress: req.ip
        });

        res.status(201).json({ message: 'Secret stored successfully', id: secret.id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.listSecrets = async (req, res) => {
    try {
        const secrets = await Secret.findAll({
            attributes: ['id', 'name', 'type', 'description', 'expiresAt', 'createdAt']
        });
        res.json(secrets);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Feature 4 & 12C: Runtime Decryption (Restricted & Time-Bound)
exports.getSecret = async (req, res) => {
    try {
        const { id } = req.params;

        // EXPLICIT RESTRICTION: DevOps cannot reveal secrets
        if (req.user.role === 'DevOps' || req.user.role === 'Automation') {
            return res.status(403).json({ error: 'DevOps and Automation roles are not authorized to reveal secret data.' });
        }

        const secret = await Secret.findByPk(id);
        if (!secret) return res.status(404).json({ error: 'Secret not found' });

        // Check Expiration
        if (secret.expiresAt && new Date() > new Date(secret.expiresAt)) {
            return res.status(403).json({ error: 'Secret has expired' });
        }

        if (secret.type === 'DB2_HASH') {
            return res.status(400).json({ error: 'Cannot decrypt a hash' });
        }

        // Decrypt
        const plaintext = CryptoService.decrypt(
            secret.encryptedValue,
            secret.iv,
            secret.authTag,
            secret.keyVersion
        );

        await AuditLog.create({
            userId: req.user.id,
            action: 'DECRYPT',
            details: `Accessed secret ${secret.name}`,
            resourceId: secret.id,
            ipAddress: req.ip
        });

        res.json({ value: plaintext });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAuditLogs = async (req, res) => {
    try {
        const logs = await AuditLog.findAll({
            order: [['createdAt', 'DESC']],
            limit: 100
        });

        await AuditService.log(req.user.id, 'VIEW_AUDIT_LOGS', 'Viewed audit logs', req.ip);

        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.rotateSecret = async (req, res) => {
    try {
        const { id } = req.params;
        const { newValue } = req.body;

        const secret = await Secret.findByPk(id);
        if (!secret) return res.status(404).json({ error: 'Secret not found' });

        const encryptedData = CryptoService.encrypt(newValue);

        secret.encryptedValue = encryptedData.encryptedValue;
        secret.iv = encryptedData.iv;
        secret.authTag = encryptedData.authTag;
        secret.keyVersion = encryptedData.keyVersion;

        await secret.save();

        await AuditLog.create({
            userId: req.user.id,
            action: 'ROTATE_SECRET',
            details: `Rotated credentials for secret: ${secret.name}`,
            resourceId: secret.id,
            ipAddress: req.ip
        });

        res.json({ message: 'Secret rotated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.updateSecret = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, type, description } = req.body;

        const secret = await Secret.findByPk(id);
        if (!secret) return res.status(404).json({ error: 'Secret not found' });

        if (name) secret.name = name;
        if (type) secret.type = type;
        if (description !== undefined) secret.description = description;

        await secret.save();

        await AuditLog.create({
            userId: req.user.id,
            action: 'UPDATE_SECRET',
            details: `Updated metadata for secret: ${secret.name}`,
            resourceId: secret.id,
            ipAddress: req.ip
        });

        res.json({ message: 'Secret updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteSecret = async (req, res) => {
    try {
        const { id } = req.params;

        const secret = await Secret.findByPk(id);
        if (!secret) return res.status(404).json({ error: 'Secret not found' });

        await secret.destroy();

        await AuditLog.create({
            userId: req.user.id,
            action: 'DELETE_SECRET',
            details: `Deleted secret: ${secret.name}`,
            resourceId: secret.id,
            ipAddress: req.ip
        });

        res.json({ message: 'Secret deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
