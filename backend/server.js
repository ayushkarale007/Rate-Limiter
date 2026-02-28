import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── CORS ────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    methods: ["GET", "POST"],
  })
);

app.use(express.json());

// ─── Token Bucket Rate Limiter ───────────────────────────────────────────────

const buckets = new Map();

// Configuration
const CAPACITY = 10; // max tokens (burst size)
const REFILL_RATE = 10 / 60; // tokens added per second (10 per minute)

/**
 * Rate-limiter middleware using the Token Bucket algorithm.
 *
 * Each client IP gets a bucket that:
 *   - Starts with `CAPACITY` tokens.
 *   - Refills at `REFILL_RATE` tokens/second, capped at `CAPACITY`.
 *   - Consumes 1 token per allowed request.
 *   - Returns 429 when the bucket is empty.
 */
function rateLimiter(req, res, next) {
  const key = req.ip;
  const now = Date.now() / 1000; // seconds

  // Create a new bucket for first-time visitors
  if (!buckets.has(key)) {
    buckets.set(key, {
      tokens: CAPACITY,
      lastRefill: now,
    });
  }

  const bucket = buckets.get(key);

  // Refill tokens based on elapsed time
  const elapsed = now - bucket.lastRefill;
  const tokensToAdd = elapsed * REFILL_RATE;
  bucket.tokens = Math.min(CAPACITY, bucket.tokens + tokensToAdd);
  bucket.lastRefill = now;

  // Allow or reject
  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    // Attach bucket info so routes can expose it
    req.rateLimitInfo = {
      remaining: Math.floor(bucket.tokens),
      limit: CAPACITY,
      retryAfterSec: null,
    };
    next();
  } else {
    const retryAfter = Math.ceil((1 - bucket.tokens) / REFILL_RATE);
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      success: false,
      message: "Too Many Requests — rate limit exceeded",
      retryAfterSec: retryAfter,
    });
  }
}

// ─── Cleanup stale buckets every 60 s ────────────────────────────────────────
setInterval(() => {
  const now = Date.now() / 1000;
  for (const [key, bucket] of buckets) {
    if (now - bucket.lastRefill > 120) {
      buckets.delete(key);
    }
  }
}, 60_000);

// ─── Apply rate limiter globally ─────────────────────────────────────────────
app.use(rateLimiter);

// ─── Routes ──────────────────────────────────────────────────────────────────

// Health check (also rate-limited)
app.get("/api/ping", (_req, res) => {
  res.json({ success: true, message: "pong" });
});

// Main demo endpoint
app.get("/api/data", (req, res) => {
  res.json({
    success: true,
    message: "Request successful ✅",
    data: {
      timestamp: new Date().toISOString(),
      tokensRemaining: req.rateLimitInfo.remaining,
      limit: req.rateLimitInfo.limit,
    },
  });
});

// Bucket status for the requesting IP (useful for the frontend dashboard)
app.get("/api/status", (req, res) => {
  const key = req.ip;
  const bucket = buckets.get(key);

  if (!bucket) {
    return res.json({
      success: true,
      tokens: CAPACITY,
      capacity: CAPACITY,
      refillRate: REFILL_RATE,
    });
  }

  // Peek at current token count (don't mutate)
  const now = Date.now() / 1000;
  const elapsed = now - bucket.lastRefill;
  const currentTokens = Math.min(CAPACITY, bucket.tokens + elapsed * REFILL_RATE);

  res.json({
    success: true,
    tokens: Math.floor(currentTokens),
    capacity: CAPACITY,
    refillRate: REFILL_RATE,
  });
});

// ─── Start server ────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀  Rate-Limiter backend running on http://localhost:${PORT}`);
  console.log(`   Capacity : ${CAPACITY} tokens`);
  console.log(`   Refill   : ${REFILL_RATE.toFixed(4)} tokens/sec (~${Math.round(REFILL_RATE * 60)}/min)`);
});
