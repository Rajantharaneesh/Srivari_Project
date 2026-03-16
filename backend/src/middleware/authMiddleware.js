const jwt = require('jsonwebtoken');
const redisClient = require('../config/redis');

module.exports = async (req, res, next) => {
    let token = req.cookies?.token;

    if (!token && req.headers['authorization']) {
        token = req.headers['authorization'].split(' ')[1];
    }

    if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Check Redis for active session
        const storedToken = await redisClient.get(`session:${decoded.id}`);

        // Strict Session Check: Token must match what's in Redis
        // This allows immediate revocation/logout by deleting the key in Redis.
        // If not found or mismatch, deny access.
        if (!storedToken || storedToken !== token) {
            return res.status(401).json({ error: 'Session expired or revoked.' });
        }

        req.user = decoded; // { id, username, role }
        next();
    } catch (ex) {
        res.status(400).json({ error: 'Invalid token.' });
    }
};
