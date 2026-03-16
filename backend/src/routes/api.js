const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const secretController = require('../controllers/secretController');
const authMiddleware = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const validate = require('../middleware/validationMiddleware');
const { middleware: rateLimiter } = require('../middleware/rateLimitMiddleware');

// Auth Routes
router.post('/auth/login', validate('login'), authController.login);
router.post('/auth/logout', authController.logout);
router.post('/auth/forgot-password', authController.forgotPassword);
router.post('/auth/change-password', authController.changePassword);
router.post('/auth/unlock',
    rateLimiter('unlock', 5, 60),
    authMiddleware,
    rbacMiddleware(['Admin']),
    validate('unlockUser'),
    authController.unlockUser
);

// Secret Routes
// 1. Create Secret: Allowed for Admin and DevOps
router.post('/secrets',
    authMiddleware,
    rbacMiddleware(['Admin', 'Developer']),
    validate('createSecret'),
    secretController.createSecret
);

// 2. List Secrets (Metadata): Allowed for all authenticated roles
router.get('/secrets',
    authMiddleware,
    secretController.listSecrets
);

// 3. Retrieve Secret (Decrypt): RESTRICTED to Automation (or Admin if needed for recovery, but strictly audited)
// Feature 4 implies "Authorized Systems" which usually map to 'Automation' role or specific App IDs.
// For this app, we'll allow 'DevOps' and 'Automation' (if we had it) or 'Admin'.
// Let's restrict to 'Admin' and 'DevOps' for now as per "Client technical employee".
router.get('/secrets/:id',
    authMiddleware,
    rbacMiddleware(['Admin', 'Developer']),
    secretController.getSecret
);

router.put('/secrets/:id/rotate',
    authMiddleware,
    rbacMiddleware(['Admin']),
    secretController.rotateSecret
);

router.put('/secrets/:id',
    authMiddleware,
    rbacMiddleware(['Admin', 'Developer']),
    secretController.updateSecret
);

router.delete('/secrets/:id',
    authMiddleware,
    rbacMiddleware(['Admin', 'Developer']),
    secretController.deleteSecret
);

router.get('/audit',
    authMiddleware,
    rbacMiddleware(['Admin', 'Auditor']),
    secretController.getAuditLogs
);

const credentialController = require('../controllers/credentialController');

// DB2 Credential Routes
router.post('/credentials/hash',
    authMiddleware,
    rbacMiddleware(['Admin', 'DevOps', 'Automation', 'Developer']),
    validate('hashCredential'),
    credentialController.hashCredential
);

router.post('/credentials/verify',
    rateLimiter('verify', 10, 60), // 10 attempts per minute
    authMiddleware,
    rbacMiddleware(['Admin', 'DevOps', 'Automation', 'Auditor', 'Developer']),
    validate('verifyCredential'),
    credentialController.verifyCredential
);

const userController = require('../controllers/userController');

// Admin & Auditor User Routes
router.get('/users',
    authMiddleware,
    rbacMiddleware(['Admin', 'Auditor']),
    userController.getUsers
);

router.get('/users/locked',
    authMiddleware,
    rbacMiddleware(['Admin', 'Auditor']),
    userController.getLockedUsers
);

router.post('/users',
    authMiddleware,
    rbacMiddleware(['Admin']),
    userController.createUser
);

router.post('/users/bulk-create',
    authMiddleware,
    rbacMiddleware(['Admin']),
    userController.bulkCreateUsers
);

router.delete('/users/:id',
    authMiddleware,
    rbacMiddleware(['Admin']),
    userController.deleteUser
);

router.get('/users/reset-requests',
    authMiddleware,
    rbacMiddleware(['Admin']),
    userController.getResetRequests
);

router.post('/users/:id/reset',
    authMiddleware,
    rbacMiddleware(['Admin']),
    userController.resetUserPassword
);

router.post('/users/:id/reject-reset',
    authMiddleware,
    rbacMiddleware(['Admin']),
    userController.rejectResetRequest
);

const proxyController = require('../controllers/proxyController');

// Proxy Routes
router.post('/proxy/execute',
    authMiddleware,
    rbacMiddleware(['Developer', 'DevOps', 'Automation']),
    proxyController.executeProxyRequest
);

router.post('/proxy/log-access',
    authMiddleware,
    rbacMiddleware(['Developer', 'DevOps', 'Automation']),
    proxyController.logConsoleAccess
);

module.exports = router;
