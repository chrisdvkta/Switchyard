import express from "express";
import {
  login,
  logout,
  me,
  refresh,
  register,
} from "../controllers/authController";
import { requireAuth } from "../middlewares/requireAuth";
import { validateBody } from "../middlewares/validate";
import { loginSchema, refreshSchema, registerSchema } from "../schemas/auth";

const router = express.Router();

router.get("/me", requireAuth, me);
router.post("/register", validateBody(registerSchema, register));
router.post("/login", validateBody(loginSchema, login));
router.post("/refresh", validateBody(refreshSchema, refresh));
router.post("/logout", validateBody(refreshSchema, logout));

export default router;
