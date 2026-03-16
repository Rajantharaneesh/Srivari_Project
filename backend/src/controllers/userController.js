const User = require('../models/User');
const CryptoService = require('../services/CryptoService');
const AuditService = require('../services/AuditService');

exports.createUser = async (req, res) => {
    try {
        const { username, role } = req.body;

        let assignedRole = role;
        if (role === 'DevOps') assignedRole = 'Automation';

        if (!['Admin', 'Automation', 'Auditor'].includes(assignedRole)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const defaultPassword = `${username}+1234`;
        const passwordHash = await CryptoService.hashPassword(defaultPassword);

        const newUser = await User.create({
            username,
            passwordHash,
            role: assignedRole,
            requiresPasswordChange: true
        });

        await AuditService.log(req.user.id, 'CREATE_USER', `Admin created user: ${username}`, req.ip);

        res.status(201).json({ message: 'User created successfully', userId: newUser.id, username });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Prevent admin from deleting themselves
        if (user.id === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        await user.destroy();

        const redisClient = require('../config/redis');
        await redisClient.del(`session:${id}`); // Force logout if active

        const AuditService = require('../services/AuditService');
        await AuditService.log(req.user.id, 'DELETE_USER', `Admin deleted user: ${user.username}`, req.ip);

        res.json({ message: `User ${user.username} deleted successfully` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: ['id', 'username', 'role', 'createdAt']
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getResetRequests = async (req, res) => {
    try {
        const requests = await User.findAll({
            where: { resetRequested: true },
            attributes: ['id', 'username', 'role', 'updatedAt']
        });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.resetUserPassword = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const defaultPassword = `${user.username}+1234`;
        user.passwordHash = await CryptoService.hashPassword(defaultPassword);
        user.resetRequested = false;
        user.requiresPasswordChange = true;
        await user.save();

        const redisClient = require('../config/redis');
        await redisClient.del(`session:${user.id}`); // Force logout if somehow active

        await AuditService.log(req.user.id, 'RESET_PASSWORD', `Admin reset password to default for user: ${user.username}`, req.ip);

        res.json({ message: `Password for ${user.username} has been reset to default.` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.rejectResetRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        user.resetRequested = false;
        await user.save();

        const AuditService = require('../services/AuditService');
        await AuditService.log(req.user.id, 'REJECT_RESET_REQUEST', `Admin rejected password reset for user: ${user.username}`, req.ip);

        res.json({ message: `Password reset request for ${user.username} has been rejected.` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getLockedUsers = async (req, res) => {
    try {
        const redisClient = require('../config/redis');
        const keys = await redisClient.keys('lockout:*');
        const lockedUsernames = keys.map(key => key.replace('lockout:', ''));

        // Optionally fetch the User objects if we need IDs
        const lockedUsers = await User.findAll({
            where: { username: lockedUsernames },
            attributes: ['id', 'username', 'role']
        });

        res.json(lockedUsers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createUser = async (req, res) => {
    try {
        const { username, role } = req.body;

        let assignedRole = role;
        if (role === 'DevOps') assignedRole = 'Automation';

        if (!['Admin', 'Automation', 'Auditor'].includes(assignedRole)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const defaultPassword = `${username}+1234`;
        const passwordHash = await CryptoService.hashPassword(defaultPassword);

        const newUser = await User.create({
            username,
            passwordHash,
            role: assignedRole,
            requiresPasswordChange: true
        });

        await AuditService.log(req.user.id, 'CREATE_USER', `Admin created user: ${username}`, req.ip);

        res.status(201).json({ message: 'User created successfully', userId: newUser.id, username });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.bulkCreateUsers = async (req, res) => {
    try {
        const { users } = req.body;
        if (!users || !Array.isArray(users)) {
            return res.status(400).json({ error: 'Invalid input. Expected an array of users.' });
        }

        let createdCount = 0;
        let errors = [];

        for (const u of users) {
            let { username, role } = u;
            if (!username || !role) {
                errors.push(`Skipped invalid entry: ${JSON.stringify(u)}`);
                continue;
            }

            let assignedRole = role;
            if (role === 'DevOps') assignedRole = 'Automation';

            if (!['Admin', 'Automation', 'Auditor'].includes(assignedRole)) {
                errors.push(`Skipped ${username}: Invalid role`);
                continue;
            }

            const existing = await User.findOne({ where: { username } });
            if (existing) {
                errors.push(`Skipped ${username}: Already exists`);
                continue;
            }

            const defaultPassword = `${username}+1234`;
            const passwordHash = await CryptoService.hashPassword(defaultPassword);

            await User.create({
                username,
                passwordHash,
                role: assignedRole,
                requiresPasswordChange: true
            });
            createdCount++;
        }

        await AuditService.log(req.user.id, 'BULK_CREATE', `Admin bulk created ${createdCount} users`, req.ip);

        res.status(201).json({
            message: `Bulk creation complete. Created ${createdCount} users.`,
            errors
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
