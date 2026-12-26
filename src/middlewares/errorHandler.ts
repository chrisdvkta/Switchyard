import type { ErrorRequestHandler, RequestHandler } from "express";
import { MulterError } from "multer";
import { Prisma } from "../../prisma/generated/client";
import {
  AppError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  PayloadTooLargeError,
} from "../errors";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`No route for ${req.method} ${req.path}`));
};

/** Translates known library errors. Returns undefined for unexpected ones. */
function toAppError(error: unknown): AppError | undefined {
  if (error instanceof AppError) return error;

  if (error instanceof MulterError) {
    return error.code === "LIMIT_FILE_SIZE"
      ? new PayloadTooLargeError("The file is too large")
      : new BadRequestError(error.message);
  }

  // The checks in the services can lose a race; the database constraint is final.
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return new ConflictError("Already exists");
    if (error.code === "P2003")
      return new ConflictError("A related record no longer exists");
    if (error.code === "P2025") return new NotFoundError();
  }

  // Errors raised by express.json() and the router carry a 4xx status.
  if (error instanceof Error && "status" in error) {
    if (error.status === 413) return new PayloadTooLargeError();
    if (error.status === 400) return new BadRequestError("Malformed request");
  }
  return undefined;
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  let appError = toAppError(error);
  if (!appError) {
    console.error(error);
    appError = new AppError(500, "INTERNAL_ERROR", "Internal server error");
  }

  const { code, message, details } = appError;
  res.status(appError.statusCode).json({ error: { code, message, details } });
};
