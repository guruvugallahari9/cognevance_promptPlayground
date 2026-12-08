import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header('x-request-id');
  const requestId =
    incoming && /^[a-zA-Z0-9_-]{6,64}$/.test(incoming)
      ? incoming
      : `req_${crypto.randomUUID().slice(0, 12)}`;
  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

export function createHelmetMiddleware() {
  // frameguard and CSP disabled to ensure smooth rendering inside AI Studio iframe previews
  // while keeping X-Content-Type-Options, Referrer-Policy, DNS prefetch control, and MIME hardening active.
  return helmet({
    frameguard: false,
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  });
}

export function buildAllowedOrigins(): Set<string> {
  const allowlist = new Set<string>();
  const rawAllowed = (process.env.ALLOWED_ORIGIN || '').trim();
  if (rawAllowed) {
    for (const entry of rawAllowed.split(',')) {
      const cleaned = entry.trim().replace(/\/+$/, '');
      if (cleaned) allowlist.add(cleaned);
    }
  }

  const toHttpsOrigin = (hostOrUrl?: string) => {
    const cleaned = (hostOrUrl || '').trim();
    if (!cleaned) return undefined;
    return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  };

  const platformUrls = [
    process.env.APP_URL,
    process.env.RENDER_EXTERNAL_URL,
    toHttpsOrigin(process.env.VERCEL_URL),
    toHttpsOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL),
    toHttpsOrigin(process.env.VERCEL_BRANCH_URL),
  ];

  for (const candidate of platformUrls) {
    if (!candidate) continue;
    try {
      allowlist.add(new URL(candidate.trim()).origin);
    } catch {
      // Ignore malformed env URL
    }
  }

  return allowlist;
}

export function createCorsMiddleware() {
  return cors({
    origin(origin, callback) {
      // Allow same-origin / non-browser requests (curl, Supertest, server health probes)
      if (!origin) {
        return callback(null, true);
      }

      const allowlist = buildAllowedOrigins();

      if (process.env.NODE_ENV !== 'production') {
        try {
          const parsed = new URL(origin);
          if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
            return callback(null, true);
          }
        } catch {
          return callback(new Error('Invalid Origin header'));
        }
      }

      if (allowlist.has(origin)) {
        return callback(null, true);
      }

      // If no explicit origins are configured in non-production preview, allow preview origin;
      // in production, require explicit ALLOWED_ORIGIN / APP_URL / VERCEL_URL / RENDER_EXTERNAL_URL match.
      if (process.env.NODE_ENV !== 'production' && allowlist.size === 0) {
        return callback(null, true);
      }

      return callback(new Error('Origin not permitted by CORS policy'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Request-Id'],
    credentials: false,
    maxAge: 600,
  });
}

export function createApiRateLimiter(options?: { max?: number; windowMs?: number }) {
  const max = options?.max ?? (process.env.NODE_ENV === 'test' ? 1000 : 60);
  const windowMs = options?.windowMs ?? 60 * 1000;

  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests sent to the API. Please wait a minute before trying again.',
        },
        requestId: res.locals.requestId,
        timestamp: new Date().toISOString(),
      });
    },
  });
}

export function createGenerationRateLimiter(options?: { max?: number; windowMs?: number }) {
  const parsedEnvMax = Number(process.env.LLM_RATE_LIMIT_MAX);
  const envMax =
    Number.isFinite(parsedEnvMax) && parsedEnvMax > 0 ? Math.floor(parsedEnvMax) : undefined;
  const max = options?.max ?? envMax ?? (process.env.NODE_ENV === 'test' ? 1000 : 20);
  const windowMs = options?.windowMs ?? 60 * 1000;

  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      res.status(429).json({
        success: false,
        error: {
          code: 'LLM_RATE_LIMIT_EXCEEDED',
          message:
            'AI generation rate limit reached for this client. Please wait a minute before running additional prompts.',
        },
        requestId: res.locals.requestId,
        timestamp: new Date().toISOString(),
      });
    },
  });
}
