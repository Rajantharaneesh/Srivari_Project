require('dotenv').config();
const sss = require('shamirs-secret-sharing');

// 1. Get the Master Key from .env
const masterKeyHex = process.env.KEY_V1;

if (!masterKeyHex) {
    console.error("❌ KEY_V1 not found in .env");
    process.exit(1);
}

if (masterKeyHex.length !== 64) {
    console.error("❌ KEY_V1 must be 32 bytes (64 hex chars)");
    process.exit(1);
}

const masterKeyBuffer = Buffer.from(masterKeyHex, 'hex');

// 2. Split keys into 3 shares, with a threshold of 2
console.log("🔐 Splitting Master Key using Shamir's Secret Sharing (3 shares, threshold=2)...");

const shares = sss.split(masterKeyBuffer, { shares: 3, threshold: 2 });

console.log("\n⚠️  IMPORTANT: Store these shares securely! You need any 2 to start the server.\n");

shares.forEach((share, index) => {
    console.log(`Share ${index + 1}: ${share.toString('hex')}`);
});

console.log("\n✅ Done. You should verify this by restarting the server later.");
