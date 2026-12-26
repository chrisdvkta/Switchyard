import { AppError } from "./AppError";

export { AppError };

export class BadRequestError extends AppError {
  constructor(message = "Bad request", details?: unknown) {
    super(400, "BAD_REQUEST", message, details);
  }
}

/** The caller is not authenticated. */
export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", details?: unknown) {
    super(401, "UNAUTHORIZED", message, details);
  }
}

/** The caller is authenticated but not allowed to do this. */
export class ForbiddenError extends AppError {
  constructor(message = "You are not allowed to do this", details?: unknown) {
    super(403, "FORBIDDEN", message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found", details?: unknown) {
    super(404, "NOT_FOUND", message, details);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Conflict", details?: unknown) {
    super(409, "CONFLICT", message, details);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = "Payload too large", details?: unknown) {
    super(413, "PAYLOAD_TOO_LARGE", message, details);
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(message = "Unsupported file type", details?: unknown) {
    super(415, "UNSUPPORTED_MEDIA_TYPE", message, details);
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", details?: unknown) {
    super(422, "VALIDATION_ERROR", message, details);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = "Too many requests, try again later") {
    super(429, "TOO_MANY_REQUESTS", message);
  }
}
