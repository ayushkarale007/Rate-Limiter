import { Router } from "express";

const router = Router();

// Health check
router.get("/ping", (_req, res) => {
  res.json({ success: true, message: "pong" });
});

export default router;
