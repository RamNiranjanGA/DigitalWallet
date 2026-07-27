import { rateLimit } from 'express-rate-limit';

/**
 * Standard API rate limiter.
 * Limits general requests to 100 in production, but increases to 5000 in development per 15 minutes.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: process.env.NODE_ENV === 'production' ? 100 : 5000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
});

/**
 * Strict money transfer rate limiter.
 * Limits wallet-to-wallet transfers to 5 in production, but increases to 100 in development per minute.
 */
export const transferLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  limit: process.env.NODE_ENV === 'production' ? 5 : 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many transfer attempts. Please wait a minute before trying again.',
  },
});
