import app from "./app.js";
import config from "./config/index.js";

const { port, rateLimit } = config;

app.listen(port, () => {
  console.log(`🚀  Rate-Limiter backend running on http://localhost:${port}`);
  console.log(`   Capacity : ${rateLimit.capacity} tokens`);
  console.log(
    `   Refill   : ${rateLimit.refillRate.toFixed(4)} tokens/sec (~${Math.round(rateLimit.refillRate * 60)}/min)`,
  );
});
