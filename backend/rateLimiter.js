import Redis from "ioredis";

// ─── Redis Connection ───────────────────────────────────────────────────────
const redis = new Redis({
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: process.env.REDIS_PORT || 6379,
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

let redisConnected = false;
redis.on("error", (err) => {
  redisConnected = false;
  console.error("[Redis] Connection error:", err.message);
});
redis.on("connect", () => {
  redisConnected = true;
  console.log("[Redis] Connected successfully");
});

// ─── Lua Script: Atomic Token Bucket ────────────────────────────────────────
// Runs entirely inside Redis → single atomic operation → no race conditions.
//
// KEYS[1] = rate-limit key (e.g. "rl:<ip>")
// ARGV[1] = maxTokens   – bucket capacity
// ARGV[2] = refillRate  – tokens added per second
// ARGV[3] = now          – current Unix timestamp (seconds)
//
// Returns: [allowed (0|1), remaining, resetTimestamp]
const LUA_TOKEN_BUCKET = `
  local key        = KEYS[1]
  local maxTokens  = tonumber(ARGV[1])
  local refillRate = tonumber(ARGV[2])
  local now        = tonumber(ARGV[3])

  -- Step 1: Read current bucket state (or initialise defaults)
  local bucket = redis.call('HMGET', key, 'tokens', 'lastRefill')
  local tokens     = tonumber(bucket[1])
  local lastRefill = tonumber(bucket[2])

  if tokens == nil then
    tokens     = maxTokens
    lastRefill = now
  end

  -- Step 2: Refill tokens based on elapsed time
  local elapsed   = math.max(0, now - lastRefill)
  local newTokens = elapsed * refillRate
  tokens          = math.min(maxTokens, tokens + newTokens)

  -- Step 3: Try to consume one token
  local allowed   = 0
  local remaining = 0

  if tokens >= 1 then
    allowed   = 1
    tokens    = tokens - 1
    remaining = math.floor(tokens)
  else
    remaining = 0
  end

  -- Step 4: Persist updated state
  redis.call('HMSET', key, 'tokens', tokens, 'lastRefill', now)

  -- Auto-expire key after full bucket refill window
  local ttl = math.ceil(maxTokens / refillRate)
  redis.call('EXPIRE', key, ttl)

  -- Step 5: Compute reset time
  local resetTime = now + math.ceil((maxTokens - remaining) / refillRate)

  return { allowed, remaining, resetTime }
`;

// ─── Configuration (10 requests per minute) ─────────────────────────────────
const MAX_TOKENS = 10;
const REFILL_RATE = 10 / 60; // tokens per second

// ─── In-memory stats tracking ───────────────────────────────────────────────
const stats = { allowed: 0, rejected: 0 };

function recordAllowed() { stats.allowed++; }
function recordRejected() { stats.rejected++; }
function getAndResetStats() {
  const s = { ...stats };
  stats.allowed = 0;
  stats.rejected = 0;
  return s;
}

// ─── Middleware ──────────────────────────────────────────────────────────────
function rateLimiter() {
  return async (req, res, next) => {
    const key = `rl:${req.ip}`;
    const now = Math.floor(Date.now() / 1000);

    try {
      const [allowed, remaining, resetTimestamp] = await redis.eval(
        LUA_TOKEN_BUCKET, 1, key, MAX_TOKENS, REFILL_RATE, now
      );

      res.set({
        "X-RateLimit-Limit": String(MAX_TOKENS),
        "X-RateLimit-Remaining": String(remaining),
        "X-RateLimit-Reset": String(resetTimestamp),
      });

      if (allowed === 1) {
        recordAllowed();
        return next();
      }

      recordRejected();
      return res.status(429).json({
        error: "Too Many Requests",
        message: `Rate limit exceeded. Try again after ${new Date(resetTimestamp * 1000).toISOString()}`,
        retryAfter: resetTimestamp - now,
      });
    } catch (err) {
      // Fail-open: if Redis is down, let the request through
      console.error("[RateLimiter] Redis error — failing open:", err.message);
      return next();
    }
  };
}

export { redis, redisConnected, rateLimiter, getAndResetStats, MAX_TOKENS, REFILL_RATE };
