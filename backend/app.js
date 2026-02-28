import express from "express";
import cors from "cors";
import config from "./config/index.js";
import { rateLimiter } from "./middlewares/rateLimiter.js";
import routes from "./routes/index.js";

const app = express();

// ─── Global middleware ───────────────────────────────────────────────────────
app.use(
  cors({
    origin: config.clientOrigin,
    methods: ["GET", "POST"],
  }),
);

app.use(express.json());

// ─── Rate limiter (applied before routes) ────────────────────────────────────
app.use(rateLimiter);

// ─── API routes ──────────────────────────────────────────────────────────────
app.use("/api", routes);

export default app;
