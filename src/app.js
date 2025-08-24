import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { logger } from './utils/logger.js';
import formsRouter from './routes/forms.js';
import { paymentsRouter } from './routes/payments.js';
import { analyticsRouter } from './routes/analytics.js';
import eventsRouter from './routes/events.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || '*', credentials: true }));
  app.use(logger);

  // Stripe webhook requires raw body; mount that route earlier in index.js
  app.use(express.json({ limit: '1mb' }));
  app.use(bodyParser.urlencoded({ extended: true }));

  app.get('/health', (_req,res)=>res.json({ ok:true }));

  app.use('/api/forms', formsRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/events', eventsRouter);

  return app;
}
