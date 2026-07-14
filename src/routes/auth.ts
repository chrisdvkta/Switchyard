import express from "express";
import { login, me, refresh, register } from "../controllers/authController";
import { validateBody } from "../middlewares/validate";
import { loginSchema, refreshSchema, registerSchema } from "../schemas/auth";

const router = express.Router();

router.get("/me", me);
router.post("/register", validateBody(registerSchema, register));
router.post("/login", validateBody(loginSchema, login));
router.post("/refresh", validateBody(refreshSchema, refresh));
export default router;
