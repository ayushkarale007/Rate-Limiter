import { Router } from "express";

const router = Router();

// Main demo endpoint
router.get("/data", (req, res) => {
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

export default router;
