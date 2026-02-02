const { createClient } = require('redis');

const redisClient = createClient({
    password: process.env.REDIS_PASS,
    socket: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT
    }
});

redisClient.on('error', (err) => console.log('❌ Redis Client Error', err));

(async () => {
    try {
        await redisClient.connect();
        console.log("🚀 Redis Connected for Token Blacklisting");
    } catch (err) {
        console.error("❌ Redis Connection Failed:", err);
    }
})();

module.exports = redisClient;