/**
 * InMemoryRedis - A zero-dependency, in-process Redis mock
 * Mimics the 'redis' npm package (v4+) interface for basic operations.
 * Ideal for environments like Render where a real Redis service is not available.
 */

class InMemoryRedis {
    constructor() {
        this.store = new Map();
        this.timers = new Map();
        this.eventHandlers = new Map();
        this.isOpen = false;
        this.isEmbedded = true;
    }

    on(event, handler) {
        if (!this.eventHandlers.has(event)) {
            this.eventHandlers.set(event, []);
        }
        this.eventHandlers.get(event).push(handler);
    }

    async connect() {
        this.isOpen = true;
        console.log('🚀 [Embedded Redis] Using In-Memory fallback (No external service required)');
        return this;
    }

    async disconnect() {
        this.isOpen = false;
        return this;
    }

    async set(key, value, options) {
        this.store.set(key, value);
        if (options && options.EX) {
            this.expire(key, options.EX);
        }
        return 'OK';
    }

    async get(key) {
        return this.store.get(key) || null;
    }

    async del(key) {
        const deleted = this.store.delete(key);
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
            this.timers.delete(key);
        }
        return deleted ? 1 : 0;
    }

    async incr(key) {
        let val = parseInt(this.store.get(key) || '0', 10);
        val++;
        this.store.set(key, val.toString());
        return val;
    }

    async expire(key, seconds) {
        if (!this.store.has(key)) return 0;

        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
        }

        const timer = setTimeout(() => {
            this.store.delete(key);
            this.timers.delete(key);
        }, seconds * 1000);

        this.timers.set(key, timer);
        return 1;
    }

    // Support for quit, ping, etc if needed
    async quit() { return this.disconnect(); }
    async ping() { return 'PONG'; }
}

module.exports = new InMemoryRedis();
