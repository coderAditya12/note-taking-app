import { rateLimiter } from 'hono-rate-limiter';
import { Context } from 'hono';

// Helper to get client IP cleanly
const getIP = (c: Context): string =>
  c.req.header('x-forwarded-for')?.split(',')[0].trim() || c.req.header('x-real-ip') || '127.0.0.1';

// 1. Global Limiter — 100 req/min per User ID (or IP if unauthenticated)
export const globalLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 100,
  keyGenerator: (c: Context) => {
    const userId = (c.get as any)('userId') || (c.get('jwtPayload') as any)?.userId;
    return userId ? `user:${userId}` : getIP(c);
  },
  message: { error: 'Too many requests. Please try again in a minute.' },
});

// 2. Auth Limiter — 15 req/min per IP for login and signup
export const authLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 15,
  keyGenerator: (c: Context) => `auth:${getIP(c)}`,
  message: { error: 'Too many authentication attempts. Please try again after a minute.' },
});

// 3. Unlock Limiter — 5 req/min per Share Token + IP
export const unlockLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 5,
  keyGenerator: (c: Context) => `unlock:${c.req.param('token') || ''}:${getIP(c)}`,
  message: { error: 'Too many password attempts for this share link. Please try again in a minute.' },
});
