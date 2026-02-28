import { Router } from "express";
import { peekBucket } from "../middlewares/rateLimiter.js";

const router = Router();

// Bucket status for the requesting IP (useful for the frontend dashboard)
router.get("/status", (req, res) => {
  const info = peekBucket(req.ip);

  res.json({
    success: true,
    ...info,
  });
});

export default router;
