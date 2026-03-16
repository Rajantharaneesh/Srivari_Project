require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors({ origin: true, credentials: true })); // Changed CORS options for cookies
app.use(express.json());
app.use(cookieParser());

// Custom XSS Sanitizer for req.body (Express 5 compatibility)
const sanitizeObj = (obj) => {
    if (typeof obj === 'string') {
        return obj.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    if (typeof obj === 'object' && obj !== null) {
        for (let key in obj) {
            obj[key] = sanitizeObj(obj[key]);
        }
    }
    return obj;
};
app.use((req, res, next) => {
    if (req.body) req.body = sanitizeObj(req.body);
    next();
});

app.use(morgan('combined'));
const logSanitizer = require('./middleware/logSanitizer');
app.use(logSanitizer);

const apiRoutes = require('./routes/api');
const sequelize = require('./config/database');

// Routes
app.use('/api', apiRoutes);

app.get('/api-health', (req, res) => {
    res.json({ message: 'Srivari Vault Backend is Running' });
});

// Serve Frontend in Production
const frontendPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendPath));

// Catch-all for SPA client-side routing
app.get('*path', (req, res) => {
    // If it's an API route that didn't match, don't serve index.html
    if (req.url.startsWith('/api')) {
        return res.status(404).json({ error: 'API route not found' });
    }
    res.sendFile(path.join(frontendPath, 'index.html'));
});

const User = require('./models/User');
const CryptoService = require('./services/CryptoService');
const startCronJobs = require('./cronJobs');

const startServer = async () => {
    try {
        // Manual Schema Fix: SQLite doesn't handle 'alter' well via Sequelize sometimes
        console.log("🔹 Checking database schema integrity...");
        const tableInfo = await sequelize.query("PRAGMA table_info(AuditLogs);", { type: require('sequelize').QueryTypes.SELECT });
        const hasResourceId = tableInfo.some(col => col.name === 'resourceId');

        if (!hasResourceId) {
            console.log("🔹 Adding missing resourceId column to AuditLogs...");
            await sequelize.query("ALTER TABLE AuditLogs ADD COLUMN resourceId INTEGER;");
            console.log("✅ Schema updated successfully.");
        }

        // Clean up potential lingering backup tables from failed sync attempts
        await sequelize.query("DROP TABLE IF EXISTS secrets_backup;");
        await sequelize.query("DROP TABLE IF EXISTS AuditLogs_backup;");

        await sequelize.sync();

        // Auto-seed default strict users if database is empty
        const userCount = await User.count();
        if (userCount === 0) {
            console.log("🔹 No users found. Seeding default strict accounts...");

            const usersToSeed = [
                { username: 'admin', role: 'Admin', passwordPlainText: 'Admin@123' },
                { username: 'devops', role: 'Automation', passwordPlainText: 'Devops@123' },
                { username: 'auditor', role: 'Auditor', passwordPlainText: 'Auditor@123' }
            ];

            for (const u of usersToSeed) {
                const passwordHash = await CryptoService.hashPassword(u.passwordPlainText);
                await User.create({
                    username: u.username,
                    passwordHash,
                    role: u.role,
                    requiresPasswordChange: false, // Per instructions, allowing immediate login testing
                    resetRequested: false
                });
                console.log(`✅ Default '${u.username}' account created.`);
            }
        }

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            startCronJobs();
        });
    } catch (err) {
        console.error('Database sync failed:', err);
    }
};

// Only start if run directly (e.g. node src/server.js)
// If required by startup.js, wait for explicit startServer() call
if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };
