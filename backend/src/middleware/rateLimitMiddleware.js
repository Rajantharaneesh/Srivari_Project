const redisClient = require('../config/redis');

// Rate Limiting Logic
// 1. Sliding Window or Fixed Window? Fixed window is simpler for basic throttling.
// Key = `rate:${ip}:${action}`
// Value = count
// TTL = window size (e.g. 60s)

const rateLimiter = (action, limit, windowSeconds) => {
    return async (req, res, next) => {
        try {
            const ip = req.ip || req.connection.remoteAddress;
            // If user is authenticated, limit by User ID instead of IP (better for NATs)
            const identifier = req.user ? `user:${req.user.id}` : `ip:${ip}`;
            const key = `rate:${action}:${identifier}`;

            const current = await redisClient.incr(key);

            if (current === 1) {
                await redisClient.expire(key, windowSeconds);
            }

            if (current > limit) {
                return res.status(429).json({
                    error: 'Too many requests. Please try again later.'
                });
            }

            next();
        } catch (error) {
            console.error('Rate Limiter Error:', error);
            // Fail open (allow request) or fail closed?
            // Security service -> Fail closed usually, but let's allow to avoid DoS if Redis blips for legitimate users?
            // Let's Fail Open with warning for now to avoid breaking availability.
            next();
        }
    };
};

// Account Lockout Logic (Specific to Login)
// This should be called manually inside AuthController on failure
// Key = `failed_login:${username}`
const checkLockout = async (username) => {
    const key = `lockout:${username}`;
    const isLocked = await redisClient.get(key);
    return isLocked ? true : false;
};

const incrementFailedLogin = async (username) => {
    const key = `failed_login:${username}`;
    const attempts = await redisClient.incr(key);

    if (attempts >= 5) {
        // Lockout for 10 minutes
        await redisClient.set(`lockout:${username}`, 'LOCKED', 'EX', 600);
        return { locked: true, attempts };
    }
    return { locked: false, attempts };
};

const resetFailedLogin = async (username) => {
    await redisClient.del(`failed_login:${username}`);
    await redisClient.del(`lockout:${username}`);
};

module.exports = {
    middleware: rateLimiter,
    checkLockout,
    incrementFailedLogin,
    resetFailedLogin
};
