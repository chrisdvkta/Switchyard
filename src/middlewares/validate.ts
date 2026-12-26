import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType, z } from "zod";
import { ValidationError } from "../errors";
import { asyncHandler } from "../utils/asyncHandler";

type RequestPart = "params" | "query" | "body";
type RequestSchemas = Partial<Record<RequestPart, ZodType>>;

type ValidatedInput<TSchemas extends RequestSchemas> = {
  [Part in keyof TSchemas]: TSchemas[Part] extends ZodType
    ? z.output<TSchemas[Part]>
    : never;
};

type ValidatedHandler<TSchemas extends RequestSchemas> = (
  input: ValidatedInput<TSchemas>,
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>;

/**
 * Parses the request with the given schemas and calls the controller with the
 * typed result. All problems are reported together in one 422 response.
 */
export function validate<TSchemas extends RequestSchemas>(
  schemas: TSchemas,
  handler: ValidatedHandler<TSchemas>,
): RequestHandler {
  return asyncHandler(async (req, res, next) => {
    const input: Partial<Record<RequestPart, unknown>> = {};
    const issues: { path: string; message: string }[] = [];

    for (const part of ["params", "query", "body"] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const parsed = schema.safeParse(req[part]);
      if (parsed.success) {
        input[part] = parsed.data;
        continue;
      }
      for (const issue of parsed.error.issues) {
        issues.push({
          path: [part, ...issue.path].join("."),
          message: issue.message,
        });
      }
    }

    if (issues.length > 0) {
      throw new ValidationError("Validation failed", issues);
    }

    await handler(input as ValidatedInput<TSchemas>, req, res, next);
  });
}
