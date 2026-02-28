import config from "../config/index.js";

// ─── Mutable settings (can be changed at runtime via /api/config) ────────────
let settings = { ...config.rateLimit };

export function getConfig() {
  return { ...settings };
}

export function updateConfig(newSettings) {
  const prev = { ...settings };
  if (newSettings.capacity != null)
    settings.capacity = Number(newSettings.capacity);
  if (newSettings.refillRate != null)
    settings.refillRate = Number(newSettings.refillRate);
  if (newSettings.timeFrameSec != null)
    settings.timeFrameSec = Number(newSettings.timeFrameSec);
  if (newSettings.algorithm != null)
    settings.algorithm = String(newSettings.algorithm);
  if (newSettings.staleTTL != null)
    settings.staleTTL = Number(newSettings.staleTTL);

  // If capacity or refill changed, reset all buckets so new limits apply immediately
  if (
    prev.capacity !== settings.capacity ||
    prev.refillRate !== settings.refillRate
  ) {
    buckets.clear();
    stats.totalAllowed = 0;
    stats.totalRejected = 0;
    stats.recentLog = [];
  }
  return getConfig();
}

// ─── In-memory bucket store ──────────────────────────────────────────────────
const buckets = new Map();

// ─── Request stats ───────────────────────────────────────────────────────────
const stats = {
  totalAllowed: 0,
  totalRejected: 0,
  recentLog: [], // last N request outcomes { time, status }
};

const MAX_LOG_SIZE = 50;

/**
 * Rate-limiter middleware using the Token Bucket algorithm.
 *
 * Each client IP gets a bucket that:
 *   - Starts with `settings.capacity` tokens.
 *   - Refills at `settings.refillRate` tokens/second, capped at `settings.capacity`.
 *   - Consumes 1 token per allowed request.
 *   - Returns 429 when the bucket is empty.
 */
export function rateLimiter(req, res, next) {
  const { capacity, refillRate } = settings;
  const key = req.ip;
  const now = Date.now() / 1000; // seconds

  // Create a new bucket for first-time visitors
  if (!buckets.has(key)) {
    buckets.set(key, {
      tokens: capacity,
      lastRefill: now,
    });
  }

  const bucket = buckets.get(key);

  // Refill tokens based on elapsed time
  const elapsed = now - bucket.lastRefill;
  const tokensToAdd = elapsed * refillRate;
  bucket.tokens = Math.min(capacity, bucket.tokens + tokensToAdd);
  bucket.lastRefill = now;

  // Allow or reject
  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    stats.totalAllowed++;
    stats.recentLog.push({ time: Date.now(), status: 200 });
    if (stats.recentLog.length > MAX_LOG_SIZE) stats.recentLog.shift();
    // Attach bucket info so routes can expose it
    req.rateLimitInfo = {
      remaining: Math.floor(bucket.tokens),
      limit: capacity,
      retryAfterSec: null,
    };
    next();
  } else {
    const retryAfter = Math.ceil((1 - bucket.tokens) / refillRate);
    stats.totalRejected++;
    stats.recentLog.push({ time: Date.now(), status: 429 });
    if (stats.recentLog.length > MAX_LOG_SIZE) stats.recentLog.shift();
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      success: false,
      message: "Too Many Requests — rate limit exceeded",
      retryAfterSec: retryAfter,
    });
  }
}

/**
 * Peek at a bucket's current token count without mutating it.
 */
export function peekBucket(ip) {
  const { capacity, refillRate } = settings;
  const bucket = buckets.get(ip);

  if (!bucket) {
    return { tokens: capacity, capacity, refillRate };
  }

  const now = Date.now() / 1000;
  const elapsed = now - bucket.lastRefill;
  const currentTokens = Math.min(
    capacity,
    bucket.tokens + elapsed * refillRate,
  );

  return {
    tokens: Math.floor(currentTokens),
    capacity,
    refillRate,
  };
}

/**
 * Return aggregate request stats for the dashboard.
 */
export function getStats() {
  return {
    totalAllowed: stats.totalAllowed,
    totalRejected: stats.totalRejected,
    recentLog: stats.recentLog,
  };
}

// ─── Cleanup stale buckets periodically ──────────────────────────────────────
setInterval(() => {
  const now = Date.now() / 1000;
  for (const [key, bucket] of buckets) {
    if (now - bucket.lastRefill > settings.staleTTL) {
      buckets.delete(key);
    }
  }
}, config.rateLimit.cleanupInterval);
