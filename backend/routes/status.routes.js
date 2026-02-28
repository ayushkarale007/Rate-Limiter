import { Router } from "express";
import { peekBucket, getStats } from "../middlewares/rateLimiter.js";

const router = Router();

// Bucket status for the requesting IP (useful for the frontend dashboard)
router.get("/status", (req, res) => {
  const bucketInfo = peekBucket(req.ip);
  const stats = getStats();

  res.json({
    success: true,
    ...bucketInfo,
    totalAllowed: stats.totalAllowed,
    totalRejected: stats.totalRejected,
    recentLog: stats.recentLog,
  });
});

export default router;
