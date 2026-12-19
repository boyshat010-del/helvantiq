import Redis from "ioredis";

let redis: Redis | null = null;

function client() {
  if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is not configured");
  }
  redis ??= new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });
  return redis;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
) {
  const redisClient = client();
  const count = await redisClient.incr(key);
  if (count === 1) {
    await redisClient.expire(key, windowSeconds);
  }
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    resetAt: Date.now() + windowSeconds * 1000,
  };
}
