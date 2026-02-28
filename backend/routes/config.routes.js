import { Router } from "express";
import { getConfig, updateConfig } from "../middlewares/rateLimiter.js";

const router = Router();

// GET current rate limiter configuration
router.get("/config", (_req, res) => {
  res.json({ success: true, config: getConfig() });
});

// PUT update rate limiter configuration
router.put("/config", (req, res) => {
  const { capacity, refillRate, timeFrameSec, algorithm, staleTTL } = req.body;

  const updated = updateConfig({
    capacity,
    refillRate,
    timeFrameSec,
    algorithm,
    staleTTL,
  });

  res.json({
    success: true,
    message: "Configuration updated — all buckets have been reset",
    config: updated,
  });
});

export default router;
