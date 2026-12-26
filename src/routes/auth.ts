import { type RequestHandler, Router } from "express";
import { authController } from "../controllers/authController";
import { requireAuth } from "../middlewares/requireAuth";
import { validate } from "../middlewares/validate";
import { loginSchema, registerSchema } from "../schemas/auth";
import { asyncHandler } from "../utils/asyncHandler";

/** `credentialLimiter` protects the routes where passwords can be guessed. */
export function createAuthRouter(credentialLimiter: RequestHandler) {
  const router = Router();

  router.post(
    "/register",
    credentialLimiter,
    validate({ body: registerSchema }, authController.register),
  );
  router.post(
    "/login",
    credentialLimiter,
    validate({ body: loginSchema }, authController.login),
  );
  router.post("/refresh", asyncHandler(authController.refresh));
  router.post("/logout", asyncHandler(authController.logout));
  router.get("/me", requireAuth, asyncHandler(authController.me));

  return router;
}
