import dotenv from "dotenv";

dotenv.config();

const config = {
  port: process.env.PORT || 3001,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",

  // Token Bucket settings
  rateLimit: {
    capacity: 10,            // max tokens (burst size)
    refillRate: 10 / 60,     // tokens added per second
    timeFrameSec: 60,        // reference time frame in seconds (for display)
    algorithm: "Token Bucket",
    cleanupInterval: 60_000, // ms – how often to sweep stale buckets
    staleTTL: 120,           // seconds – bucket considered stale after this
  },
};

export default config;
