
import { Ratelimit } from "@upstash/ratelimit";
import redis from "@/lib/redis";

// Shared login protection: 5 attempts per IP every 15 minutes.
export const loginIpLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "ratelimit:login-ip",
  analytics: true,
});

// Registration protection: 3 attempts per IP every hour.
export const registrationLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, "1 h"),
  prefix: "ratelimit:registration",
  analytics: true,
});
