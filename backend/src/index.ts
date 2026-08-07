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
const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';

app.use(
  '*',
  cors({
    origin: (origin) => {
      // Allow allowedOrigin, localhost, or match frontend domain
      if (!origin || origin === allowedOrigin || origin.includes('localhost')) {
        return origin || allowedOrigin;
      }
      return allowedOrigin;
    },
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

const port = Number(process.env.PORT) || 4000;

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`🚀 Server is running on port ${info.port}`);
  }
);
