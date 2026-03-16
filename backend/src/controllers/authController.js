const jwt = require('jsonwebtoken');
const User = require('../models/User');
const CryptoService = require('../services/CryptoService');
const redisClient = require('../config/redis');
const AuditService = require('../services/AuditService');

exports.signup = async (req, res) => {
    try {
        const { username, password, role } = req.body;

        // Normalize role: Map 'DevOps' to 'Automation' if needed, or strictly enforce defaults
        let assignedRole = role;
        if (role === 'DevOps') assignedRole = 'Automation';

        if (!['Admin', 'Automation', 'Auditor'].includes(assignedRole)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const passwordHash = await CryptoService.hashPassword(password);

        const newUser = await User.create({
            username,
            passwordHash,
            role: assignedRole
        });

        res.status(201).json({ message: 'User created successfully', userId: newUser.id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const { checkLockout, incrementFailedLogin, resetFailedLogin } = require('../middleware/rateLimitMiddleware');

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        // 1. Check if account is locked
        if (await checkLockout(username)) {
            return res.status(403).json({ error: 'Account locked due to too many failed attempts. Try again in 10 minutes.' });
        }

        const user = await User.findOne({ where: { username } });
        if (!user) {
            // Anti-enumeration: Prevent timing attacks by hashing anyway
            await CryptoService.hashPassword(password);
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isMatch = await CryptoService.verifyPassword(password, user.passwordHash);
        if (!isMatch) {
            const { locked, attempts } = await incrementFailedLogin(username);
            if (locked) {
                return res.status(403).json({ error: 'Invalid credentials. Account locked due to too many failed attempts.', locked: true });
            }
            const remaining = 5 - attempts;
            return res.status(401).json({ error: `Invalid credentials. Remaining attempts: ${remaining}`, remainingAttempts: remaining });
        }

        // Reset failed login counter on success
        await resetFailedLogin(username);

        if (user.requiresPasswordChange) {
            // Generate a short-lived temp token, do NOT set cookie
            const tempToken = jwt.sign(
                { id: user.id, username: user.username, role: user.role, temp: true },
                process.env.JWT_SECRET,
                { expiresIn: '15m' }
            );
            return res.json({ requiresPasswordChange: true, tempToken });
        }

        // Generate JWT normal flow
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        // Store session in Redis (whitelist approach or just cache user role)
        // Key: session:<userId> -> token
        await redisClient.set(`session:${user.id}`, token, { EX: 8 * 60 * 60 });

        await AuditService.log(user.id, 'LOGIN', 'User logged in', req.ip);

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 8 * 60 * 60 * 1000 // 8 hours
        });

        res.json({ token, role: user.role }); // keep token in json for easy backwards compat testing during dev, can remove later or keep for generic clients.
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.unlockUser = async (req, res) => {
    try {
        const { username } = req.body;

        // Ensure the user actually exists (optional, but good practice)
        const user = await User.findOne({ where: { username } });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        await resetFailedLogin(username);

        await AuditService.log(req.user.id, 'UNLOCK_USER', `Admin unlocked user: ${username}`, req.ip);

        res.json({ message: `User ${username} has been unlocked successfully.` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.logout = async (req, res) => {
    try {
        const token = req.cookies?.token;
        if (token) {
            // Need to require jwt if not at top, but jwt is at top
            const jwt = require('jsonwebtoken');
            const decoded = jwt.decode(token);
            if (decoded && decoded.id) {
                const redisClient = require('../config/redis');
                await redisClient.del(`session:${decoded.id}`);
            }
        }
        res.clearCookie('token');
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        const { username } = req.body;
        const user = await User.findOne({ where: { username } });
        if (user) {
            user.resetRequested = true;
            await user.save();
        }
        // Always return success to prevent timing/username enumeration
        res.json({ message: 'If the username exists, a password reset request has been submitted to your Admin.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.changePassword = async (req, res) => {
    try {
        const { tempToken, newPassword } = req.body;
        if (!tempToken || !newPassword) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Strict Complexity check
        const complexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!complexityRegex.test(newPassword)) {
            return res.status(400).json({ error: 'Password does not meet complexity requirements.' });
        }

        let decoded;
        try {
            decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
        } catch (ex) {
            return res.status(401).json({ error: 'Invalid or expired temporary token' });
        }

        if (!decoded.temp) return res.status(400).json({ error: 'Invalid token type' });

        const user = await User.findByPk(decoded.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.passwordHash = await CryptoService.hashPassword(newPassword);
        user.requiresPasswordChange = false;
        await user.save();

        // Issue real token now
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        await redisClient.set(`session:${user.id}`, token, { EX: 8 * 60 * 60 });
        await AuditService.log(user.id, 'CHANGE_PASSWORD', 'User updated complex password', req.ip);

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 8 * 60 * 60 * 1000 // 8 hours
        });

        res.json({ message: 'Password updated successfully', role: user.role });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
