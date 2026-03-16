const CryptoService = require('../services/CryptoService');
const Secret = require('../models/Secret');

exports.hashCredential = async (req, res) => {
    try {
        const { password, name, description } = req.body;

        if (!CryptoService.validatePasswordStrength(password)) {
            return res.status(400).json({
                error: 'Password does not meet strength requirements (Min 12 chars, Upper, Lower, Digit, Special)'
            });
        }

        const hash = await CryptoService.hashPassword(password);

        // Store as a Secret with type 'DB2_HASH'
        // We intentionally store the hash in 'encryptedValue' field for reuse, 
        // though conceptually it's a hash. IV/Tag will be null/unused.
        const secret = await Secret.create({
            name,
            type: 'DB2_HASH',
            encryptedValue: hash,
            iv: 'N/A', // or null if schema allows
            description,
            ownerId: req.user.id
        });

        res.status(201).json({ message: 'Credential hashed and stored securely', id: secret.id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.verifyCredential = async (req, res) => {
    try {
        const { id, password } = req.body;

        const secret = await Secret.findByPk(id);
        if (!secret || secret.type !== 'DB2_HASH') {
            return res.status(404).json({ error: 'Credential hash not found' });
        }

        const isMatch = await CryptoService.verifyPassword(password, secret.encryptedValue);

        // Secure Output: Boolean result only
        res.json({ match: isMatch });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
