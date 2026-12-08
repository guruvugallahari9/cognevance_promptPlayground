import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../services/geminiService.ts';

export function apiNotFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    error: {
      code: 'ENDPOINT_NOT_FOUND',
      message: `API endpoint ${req.method} ${req.originalUrl} does not exist.`,
    },
    requestId: res.locals.requestId,
    timestamp: new Date().toISOString(),
  });
}

export function centralizedErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const requestId = res.locals.requestId || 'unknown';
  const timestamp = new Date().toISOString();

  if (err instanceof ZodError) {
    const fieldErrors = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'request',
      message: issue.message,
    }));

    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: fieldErrors[0]?.message || 'Request validation failed.',
        details: fieldErrors,
      },
      requestId,
      timestamp,
    });
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
      requestId,
      timestamp,
    });
    return;
  }

  const bodyParserErr = err as { type?: string; status?: number; message?: string };
  if (bodyParserErr?.type === 'entity.too.large' || bodyParserErr?.status === 413) {
    res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the 100 KB server limit. Shorten the prompt or examples and try again.',
      },
      requestId,
      timestamp,
    });
    return;
  }

  if (bodyParserErr?.status === 400 && err instanceof SyntaxError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body.',
      },
      requestId,
      timestamp,
    });
    return;
  }

  if (err instanceof Error && err.message.includes('CORS')) {
    res.status(403).json({
      success: false,
      error: {
        code: 'CORS_FORBIDDEN',
        message: 'Cross-origin request blocked by server CORS policy.',
      },
      requestId,
      timestamp,
    });
    return;
  }

  // Never leak raw stack traces, internal env vars, or API keys in production responses
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred while processing the request.',
    },
    requestId,
    timestamp,
  });
}
