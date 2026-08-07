import { getCookie } from "hono/cookie";
import { verify } from "hono/jwt";
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key';
export const authMiddleware = async (c, next) => {
    const authToken = getCookie(c, "auth_token");
    if (!authToken) {
        return c.json({ error: "Unauthorized" }, 401);
    }
    // Verify JWT token using Hono's built-in verify() method
    try {
        const payload = await verify(authToken, JWT_SECRET, 'HS256');
        // Attach user info to context
        c.set('user', {
            userId: payload.userId,
            email: payload.email,
        });
        await next();
    }
    catch (error) {
        console.warn(`[Auth] JWT Verification failed: ${error?.message || error}`);
        return c.json({ error: 'Invalid or expired token' }, 401);
    }
};
