import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType, infer as zinfer } from "zod";

type ValidatedHandler<T> = (
  req: Request,
  res: Response,
  next: NextFunction,
  data: T,
) => void | Promise<void>;

export function validateBody<TSchema extends ZodType>(
  schema: TSchema,
  handler: ValidatedHandler<zinfer<TSchema>>,
): RequestHandler {
  return async (req, res, next) => {
    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "validation error",
        issues: parsed.error.issues,
      });
      return;
    }

    try {
      await handler(req, res, next, parsed.data);
    } catch (error) {
      next(error);
    }
  };
}

export function validateParams<TSchema extends ZodType>(
  schema: TSchema,
  handler: ValidatedHandler<zinfer<TSchema>>,
): RequestHandler {
  return async (req, res, next) => {
    const parsed = schema.safeParse(req.params);

    if (!parsed.success) {
      res.status(400).json({
        error: "validation error",
        issues: parsed.error.issues,
      });
      return;
    }

    try {
      await handler(req, res, next, parsed.data);
    } catch (error) {
      next(error);
    }
  };
}

export function validatePatch<
  TParamsSchema extends ZodType,
  TBodySchema extends ZodType,
>(
  paramsSchema: TParamsSchema,
  bodySchema: TBodySchema,
  handler: (
    req: Request,
    res: Response,
    next: NextFunction,
    params: zinfer<TParamsSchema>,
    body: zinfer<TBodySchema>,
  ) => void | Promise<void>,
): RequestHandler {
  return async (req, res, next) => {
    const parsedParams = paramsSchema.safeParse(req.params);
    const parsedBody = bodySchema.safeParse(req.body);
    if (!parsedParams.success || !parsedBody.success) {
      res.status(400).json({
        error: "validation error",
        issues: {
          params: parsedParams.success ? undefined : parsedParams.error.issues,
          body: parsedBody.success ? undefined : parsedBody.error.issues,
        },
      });
      return;
    }

    try {
      await handler(req, res, next, parsedParams.data, parsedBody.data);
    } catch (err) {
      next(err);
    }
  };
}

export function validateQuery<TSchema extends ZodType>(
  schema: TSchema,
  handler: ValidatedHandler<zinfer<TSchema>>,
): RequestHandler {
  return async (req, res, next) => {
    const parsed = schema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        error: "validation error",
        issues: parsed.error.issues,
      });
      return;
    }

    try {
      await handler(req, res, next, parsed.data);
    } catch (error) {
      next(error);
    }
  };
}
