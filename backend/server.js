import "dotenv/config";
import express from "express";
import cors from "cors";
import crypto from "crypto";
import { redis, redisConnected, rateLimiter, getAndResetStats, MAX_TOKENS, REFILL_RATE } from "./rateLimiter.js";

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  exposedHeaders: ["X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"],
}));
app.use(express.json());

// ─── In-memory stores (for demo; production would use Redis/DB) ─────────────
let globalConfig = {
  defaults: { capacity: 10, refillRate: 5, cleanupInterval: 300, algorithm: "Token Bucket" },
  keys: [],       // per-key configs
  patterns: [],   // pattern-based configs
};
let apiKeys = [];
let nextConfigKeyId = 1;
let nextPatternId = 1;
let nextApiKeyId = 1;

// Stats history for chart
let statsHistory = [];
let statsInterval = null;

// Collect stats every 5 seconds
function collectStats() {
  const snapshot = getAndResetStats();
  const now = new Date();
  statsHistory.push({
    time: now.toISOString(),
    allowed: snapshot.allowed,
    rejected: snapshot.rejected,
    total: snapshot.allowed + snapshot.rejected,
  });
  // Keep last 120 data points (10 minutes at 5s intervals)
  if (statsHistory.length > 120) statsHistory = statsHistory.slice(-120);
}
statsInterval = setInterval(collectStats, 5000);

// ─── Health ─────────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", redis: redisConnected ? "UP" : "DOWN" });
});

// ─── Rate-limited test endpoint ─────────────────────────────────────────────
app.get("/api/ping", rateLimiter(), (_req, res) => {
  res.json({ success: true, message: "Pong! Request allowed.", timestamp: new Date().toISOString() });
});

// ─── Dashboard Stats ────────────────────────────────────────────────────────
app.get("/api/stats", async (_req, res) => {
  try {
    // Count active rate-limit keys in Redis
    let activeKeys = 0;
    try {
      const keys = await redis.keys("rl:*");
      activeKeys = keys.length;
    } catch {}

    // Get recent stats from history
    const recent = statsHistory.slice(-1)[0] || { allowed: 0, rejected: 0, total: 0 };
    const last12 = statsHistory.slice(-12); // last minute at 5s intervals
    const totalRecent = last12.reduce((s, h) => s + h.total, 0);
    const allowedRecent = last12.reduce((s, h) => s + h.allowed, 0);
    const successRate = totalRecent > 0 ? Math.round((allowedRecent / totalRecent) * 100) : 100;

    res.json({
      activeKeys,
      requestsPerSecond: recent.total,
      successRate,
      algorithms: 1, // Token Bucket implemented
      redisStatus: redisConnected ? "UP" : "DOWN",
      recentAllowed: recent.allowed,
      recentRejected: recent.rejected,
    });
  } catch (err) {
    res.json({
      activeKeys: 0,
      requestsPerSecond: 0,
      successRate: 0,
      algorithms: 0,
      redisStatus: "DOWN",
      recentAllowed: 0,
      recentRejected: 0,
    });
  }
});

// ─── Stats History (for chart) ──────────────────────────────────────────────
app.get("/api/stats/history", (_req, res) => {
  res.json(statsHistory.slice(-120));
});

// ─── Configuration CRUD ─────────────────────────────────────────────────────
app.get("/api/config", (_req, res) => {
  res.json(globalConfig);
});

app.put("/api/config", (req, res) => {
  if (req.body.defaults) {
    globalConfig.defaults = { ...globalConfig.defaults, ...req.body.defaults };
  }
  res.json({ success: true, config: globalConfig });
});

// Per-key config
app.post("/api/config/keys", (req, res) => {
  const entry = {
    id: nextConfigKeyId++,
    name: req.body.name || "unnamed",
    capacity: req.body.capacity ?? 10,
    refillRate: req.body.refillRate ?? 5,
    algorithm: req.body.algorithm || globalConfig.defaults.algorithm,
    updated: new Date().toLocaleString(),
  };
  globalConfig.keys.push(entry);
  res.status(201).json(entry);
});

app.delete("/api/config/keys/:id", (req, res) => {
  const id = Number(req.params.id);
  globalConfig.keys = globalConfig.keys.filter((k) => k.id !== id);
  res.json({ success: true });
});

// Pattern config
app.post("/api/config/patterns", (req, res) => {
  const entry = {
    id: nextPatternId++,
    pattern: req.body.pattern || "*",
    capacity: req.body.capacity ?? 10,
    refillRate: req.body.refillRate ?? 5,
    algorithm: req.body.algorithm || globalConfig.defaults.algorithm,
  };
  globalConfig.patterns.push(entry);
  res.status(201).json(entry);
});

app.delete("/api/config/patterns/:id", (req, res) => {
  const id = Number(req.params.id);
  globalConfig.patterns = globalConfig.patterns.filter((p) => p.id !== id);
  res.json({ success: true });
});

// ─── API Keys CRUD ──────────────────────────────────────────────────────────
app.get("/api/api-keys", (_req, res) => {
  res.json(apiKeys);
});

app.post("/api/api-keys", (req, res) => {
  const key = {
    id: nextApiKeyId++,
    name: req.body.name || "unnamed",
    key: `rl_${crypto.randomBytes(24).toString("hex")}`,
    status: "active",
    created: new Date().toLocaleDateString(),
    lastUsed: "—",
    rateLimit: req.body.rateLimit ?? 100,
    usage: 0,
  };
  apiKeys.push(key);
  res.status(201).json(key);
});

app.delete("/api/api-keys/:id", (req, res) => {
  const id = Number(req.params.id);
  apiKeys = apiKeys.filter((k) => k.id !== id);
  res.json({ success: true });
});

// ─── Start Server ───────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[Server] Listening on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n[Server] Shutting down…");
  clearInterval(statsInterval);
  await redis.quit();
  process.exit(0);
});
