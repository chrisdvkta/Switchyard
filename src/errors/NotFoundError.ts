import { AppError } from "./AppError";

export class NotFoundError extends AppError {
  constructor(message = "Not found", details?: unknown) {
    super(message, 404, details);
    this.name = "NotFoundError";
  }
}
