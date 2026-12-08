import express from 'express';
import { createApiRouter } from './routes/apiRoutes.ts';
import { apiNotFoundHandler, centralizedErrorHandler } from './middleware/errorHandler.ts';
import {
  createApiRateLimiter,
  createCorsMiddleware,
  createHelmetMiddleware,
  requestIdMiddleware,
} from './middleware/security.ts';

export function createApp(options?: { rateLimitMax?: number; generationRateLimitMax?: number }) {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(requestIdMiddleware);
  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: '100kb' }));

  const apiLimiter = createApiRateLimiter({ max: options?.rateLimitMax });
  app.use(
    '/api',
    apiLimiter,
    createApiRouter({ generationRateLimitMax: options?.generationRateLimitMax })
  );

  // Ensure unknown /api/* paths always return JSON 404 instead of SPA HTML
  app.use('/api', apiNotFoundHandler);

  app.use(centralizedErrorHandler);

  return app;
}

const app = createApp();
export default app;
