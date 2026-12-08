import rateLimit from "express-rate-limit";

export const apiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, //5mins
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

// legacyHeaders: false mean?
// Earlier, rate limiters commonly used headers such as:
// X-RateLimit-Limit: 5
// X-RateLimit-Remaining: 2
// X-RateLimit-Reset: 900
