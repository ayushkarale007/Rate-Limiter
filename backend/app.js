import express from "express";
import cors from "cors";
import config from "./config/index.js";
import { rateLimiter } from "./middlewares/rateLimiter.js";
import pingRoutes from "./routes/ping.routes.js";
import statusRoutes from "./routes/status.routes.js";
import configRoutes from "./routes/config.routes.js";
import dataRoutes from "./routes/data.routes.js";

const app = express();

// ─── Global middleware ───────────────────────────────────────────────────────
app.use(
  cors({
    origin: config.clientOrigin,
    methods: ["GET", "POST", "PUT"],
  }),
);

app.use(express.json());

// ─── Routes that must always be reachable (no rate limit) ────────────────────
app.use("/api", pingRoutes);
app.use("/api", statusRoutes);
app.use("/api", configRoutes);

// ─── Rate limiter (only for business-logic routes below) ─────────────────────
app.use("/api", rateLimiter, dataRoutes);

export default app;
