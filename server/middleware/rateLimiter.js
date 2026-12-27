import rateLimit from "express-rate-limit";
import env from "../config/env.js";

const isTest = env.NODE_ENV === "test";

/**
 * General limiter. The previous 100 requests / 15 min cap broke the
 * app in normal use: the dashboard alone polls analytics every 10–30s,
 * so a single user burned the budget in minutes and then got 429s on
 * every page. 1000/15min still blunts abuse without punishing the SPA.
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  skip: () => isTest,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  skip: () => isTest,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 300,
  skip: () => isTest,
  message: {
    success: false,
    message: "API rate limit exceeded. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
