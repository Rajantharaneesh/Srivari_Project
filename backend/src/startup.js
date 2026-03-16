require('dotenv').config();
const sss = require('shamirs-secret-sharing');
const CryptoService = require('./services/CryptoService');
const { startServer } = require('./server');
const readline = require('readline');

// Secure Startup Process
// 1. Gather Key Shares (Authentication of Admin/System)
// 2. Reconstruct Master Key
// 3. Initialize CryptoService Memory
// 4. Start API Server

const reconstructKey = (shares) => {
    try {
        // Filter out empty shares
        const validShares = shares.filter(s => s && s.trim().length > 0).map(s => Buffer.from(s.trim(), 'hex'));

        if (validShares.length < 2) {
            console.error("❌ logical error: Need at least 2 shares.");
            return null;
        }

        const recovered = sss.combine(validShares);
        return recovered;
    } catch (err) {
        console.error("❌ Key reconstruction failed. Invalid shares?", err.message);
        return null;
    }
};

const main = async () => {
    console.log("========================================");
    console.log("   🔐 SECURE BOOT: KEY RECONSTRUCTION   ");
    console.log("========================================");

    // Option A: Environment Variables (For Automation/Containerization)
    const share1Env = process.env.SHARE_1;
    const share2Env = process.env.SHARE_2;

    if (share1Env && share2Env) {
        console.log("🔹 Reading shares from environment variables...");
        const masterKey = reconstructKey([share1Env, share2Env]);
        if (masterKey) {
            CryptoService.initializeKey(1, masterKey);
            await startServer();
            return;
        }
    }

    // Option B: Interactive Input (For Manual Admin Start)
    console.log("⚠️  Environment shares not found/valid. Switching to interactive mode.");

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    const ask = (query) => new Promise(resolve => rl.question(query, resolve));

    try {
        const s1 = await ask("Enter Share #1: ");
        const s2 = await ask("Enter Share #2: ");

        const masterKey = reconstructKey([s1, s2]);

        if (masterKey) {
            CryptoService.initializeKey(1, masterKey);
            console.log("✅ Key reconstructed successfully.");
            rl.close();
            await startServer();
        } else {
            console.error("❌ Failed to reconstruct master key. Server cannot start.");
            process.exit(1);
        }
    } catch (err) {
        console.error("startup error:", err);
        process.exit(1);
    }
};

main();
