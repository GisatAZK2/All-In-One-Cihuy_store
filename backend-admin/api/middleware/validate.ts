import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Reusable Zod validation middleware for Express routes.
 * Returns structured 400 validation errors without leaking internals.
 */
export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Parameter request tidak valid',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }
      req.params = parsed.data;
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Query parameter tidak valid',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }
      req.query = parsed.data;
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Payload request tidak valid',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }
      req.body = parsed.data;
    }

    next();
  };
}

module.exports = { validateRequest };
