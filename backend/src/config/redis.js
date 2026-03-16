const { createClient } = require('redis');
const embeddedRedis = require('./embeddedRedis');

let client;

if (process.env.USE_EMBEDDED_REDIS === 'true') {
    console.log('🔹 Forced Embedded Redis Mode.');
    client = embeddedRedis;
} else {
    client = createClient({
        url: `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`
    });

    client.on('error', async (err) => {
        console.error('⚠️ Real Redis Client Error (Switching to Embedded):', err.message);
        // Fallback to embedded if real Redis is not available
        if (!client.isEmbedded) {
            client = embeddedRedis;
            await client.connect();
        }
    });
}

// Connect immediately
(async () => {
    try {
        if (client.connect) {
            await client.connect();
        }
    } catch (err) {
        console.error('❌ Failed to connect to Redis, falling back to Embedded.');
        client = embeddedRedis;
        await client.connect();
    }
})();

module.exports = client;
