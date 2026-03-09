import express from "express";

import {
  login,
  register,
  forgotPassword,
  resetPassword,
} from "../controller/authController.js";

import { validateRequest } from "../middleware/validateRequest.js";

import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../util/validators/authSchemas.js";

const router = express.Router();

/**
 * ============================
 * AUTH ROUTES
 * ============================
 */

/**
 * Register
 * POST /api/auth/register
 */
router.post("/register", validateRequest(registerSchema), register);

/**
 * Login
 * POST /api/auth/login
 */
router.post("/login", validateRequest(loginSchema), login);

/**
 * Forgot password
 * POST /api/auth/forgot-password
 */
router.post(
  "/forgot-password",
  validateRequest(forgotPasswordSchema),
  forgotPassword
);

/**
 * Reset password
 * POST /api/auth/reset-password
 */
router.post(
  "/reset-password",
  validateRequest(resetPasswordSchema),
  resetPassword
);

export default router;
