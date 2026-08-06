import { Context } from 'hono';
import { setCookie } from 'hono/cookie';
import { sign } from 'hono/jwt';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import * as userModel from '../models/user.model.js';
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key';
// Input Validation Schemas
const signupSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email format'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
});
const loginSchema = z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required'),
});
// Signup Controller
export const signupController = async (c) => {
    try {
        // Step 1: Get fields from req.body safely (catch handles missing/malformed body)
        const body = await c.req.json().catch(() => ({}));
        // Step 2: Validate fields
        const validation = signupSchema.safeParse(body);
        if (!validation.success) {
            return c.json({ error: validation.error.issues[0].message }, 400);
        }
        const { name, email, password } = validation.data;
        // Step 3: DB call to check if user exists
        const existingUser = await userModel.findUserByEmail(email);
        // Step 4: If present, return error message
        if (existingUser) {
            return c.json({ error: 'User is already registered with this email' }, 409);
        }
        // Step 5: Hash password, create user, create JWT token, send as cookie
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await userModel.createUser({
            name,
            email,
            password: hashedPassword,
        });
        // Create JWT token using Hono's built-in sign()
        const token = await sign({
            userId: newUser.id,
            email: newUser.email,
            exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24, // 24 Hours
        }, JWT_SECRET);
        // Send token as HttpOnly Cookie
        setCookie(c, 'auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Lax',
            maxAge: 60 * 60 * 24, // 1 day
            path: '/',
        });
        return c.json({
            message: 'User registered successfully',
            user: newUser,
        }, 201);
    }
    catch (error) {
        console.error('Error in signupController:', error);
        return c.json({ error: 'Internal server error during registration' }, 500);
    }
};
// Login Controller
export const loginController = async (c) => {
    try {
        const body = await c.req.json();
        const validation = loginSchema.safeParse(body);
        if (!validation.success) {
            return c.json({ error: validation.error.issues[0].message }, 400);
        }
        const { email, password } = validation.data;
        const user = await userModel.findUserByEmail(email);
        if (!user) {
            return c.json({ error: 'User not found' }, 404);
        }
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return c.json({ error: 'Invalid email or password' }, 401);
        }
        const token = await sign({
            userId: user.id,
            email: user.email,
            exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
        }, JWT_SECRET);
        setCookie(c, 'auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Lax',
            maxAge: 60 * 60 * 24,
            path: '/',
        });
        return c.json({
            message: 'Logged in successfully',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                createdAt: user.createdAt,
            },
        });
    }
    catch (error) {
        console.error('Error in loginController:', error);
        return c.json({ error: 'Internal server error during login' }, 500);
    }
};
// Logout Controller
export const logoutController = (c) => {
    try {
        setCookie(c, 'auth_token', '', {
            httpOnly: true,
            maxAge: 0,
            path: '/',
        });
        return c.json({ message: 'Logged out successfully' });
    }
    catch (error) {
        console.error('Error in logoutController:', error);
        return c.json({ error: 'Internal server error during logout' }, 500);
    }
};
// Get Current User Profile Controller
export const getMeController = async (c) => {
    try {
        const currentUser = c.get('user');
        const user = await userModel.findUserByEmail(currentUser.email);
        if (!user) {
            return c.json({ error: 'User not found' }, 404);
        }
        return c.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                createdAt: user.createdAt,
            },
        });
    }
    catch (error) {
        console.error('Error in getMeController:', error);
        return c.json({ error: 'Internal server error fetching user profile' }, 500);
    }
};
