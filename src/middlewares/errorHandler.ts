import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/AppError";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode!).json({
      error: {
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  console.error(err);

  res.status(500).json({
    error: {
      message: "Internal server error",
    },
  });
};
