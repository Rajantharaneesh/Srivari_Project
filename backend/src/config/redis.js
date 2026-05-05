const { createClient } = require('redis');
const embeddedRedis = require('./embeddedRedis');

let client;

// Determine if we should use embedded Redis
// 1. Explicitly requested via env
// 2. No Redis host specified (default for local/Render without service)
const useEmbedded = (process.env.USE_EMBEDDED_REDIS === 'true') || (!process.env.REDIS_HOST);

if (useEmbedded) {
    console.log('🚀 [Redis] Initializing Embedded In-Memory Provider...');
    client = embeddedRedis;
} else {
    console.log(`📡 [Redis] Connecting to external service at ${process.env.REDIS_HOST}:${process.env.REDIS_PORT || 6379}`);
    client = createClient({
        socket: {
            host: process.env.REDIS_HOST,
            port: parseInt(process.env.REDIS_PORT || '6379', 10)
        }
    });

    client.on('error', async (err) => {
        console.error('⚠️ [Redis] External Client Error:', err.message);
        // Fallback to embedded if real Redis is not available and we haven't already fallen back
        if (client && !client.isEmbedded) {
            console.log('🔄 [Redis] Falling back to Embedded Provider...');
            client = embeddedRedis;
            await client.connect();
        }
    });
}

// Connect immediately
(async () => {
    try {
        if (client && typeof client.connect === 'function') {
            await client.connect();
        }
    } catch (err) {
        console.error('❌ [Redis] Failed to connect, falling back to Embedded.');
        client = embeddedRedis;
        await client.connect();
    }
})();

module.exports = client;
