import { serve } from '@hono/node-server';
import { compress } from "hono/compress";
import { Hono } from 'hono';
import authRoutes from './routes/auth.routes.js';
import noteRoutes from './routes/note.route.js';
import shareRoutes from './routes/share.route.js';
import { globalLimiter } from './middleware/rate-limiter.middleware.js';

import { cors } from 'hono/cors';

const app = new Hono();

// Enable CORS for frontend client
app.use(
  '*',
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(compress());
app.use('*', globalLimiter);

// Root test route
app.get('/', (c) => {
  return c.text('Hello Hono!');
});

// Register auth routes under /auth prefix
app.route('/auth', authRoutes);

// Register note routes under /notes prefix
app.route('/notes', noteRoutes);

// Register share routes
app.route('/share', shareRoutes);

serve(
  {
    fetch: app.fetch,
    port: Number(process.env.PORT) || 4000,
  },
  (info) => {
    console.log(`🚀 Server is running on http://localhost:${info.port}`);
  }
);
