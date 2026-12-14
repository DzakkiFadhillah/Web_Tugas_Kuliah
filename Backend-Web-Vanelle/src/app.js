import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env, allowedOrigins } from './config/env.js';
import { originGuard } from './middleware/origin.js';
import { errorHandler, notFound } from './middleware/errors.js';
import authRoutes from './routes/auth.js';
import orderRoutes from './routes/orders.js';
import inquiryRoutes from './routes/inquiries.js';
import accountRoutes from './routes/account.js';
import catalogRoutes from './routes/catalog.js';
import { getPool } from './db/pool.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false);
  app.use(helmet());
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      if (!origin || !allowedOrigins.includes(origin)) return res.status(403).end();
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      return res.status(204).end();
    }
    return next();
  });
  app.use('/api', originGuard);
  app.use(express.json({ limit: '20kb', strict: true }));
  app.use(cookieParser());
  app.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 180, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } } }));
  const health = async (_req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ status: 'unavailable' });
    try { await pool.query('SELECT 1'); return res.json({ status: 'ok' }); }
    catch { return res.status(503).json({ status: 'unavailable' }); }
  };
  app.get('/health', health);
  app.get('/api/health', health);
  app.use('/api/auth', authRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/inquiries', inquiryRoutes);
  app.use('/api/account', accountRoutes);
  app.use('/api/catalog', catalogRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
const app = createApp();
export default app;
