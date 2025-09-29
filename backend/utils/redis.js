// utils/redis.js
import Redis from "ioredis";

let client;

export function getRedis() {
  if (!client) {
    const url = process.env.REDIS_URL || "redis://127.0.0.1:6379/0";
    client = new Redis(url, {
      maxRetriesPerRequest: null, // prevent Redis client crashes on heavy load
    });

    client.on("connect", () => {
      console.log("✅ Redis connected:", url);
    });

    client.on("error", (err) => {
      console.error("❌ Redis error:", err.message);
    });
  }
  return client;
}
