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
        issues: parsed.error.cause,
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
