import { z } from "zod";

/**
 * ============================
 * REGISTER
 * ============================
 */
export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),

    email: z.string().email("Invalid email address"),

    password: z.string().min(6, "Password must be at least 6 characters"),

    role: z.enum(["admin", "user"]).optional(),
  }),
});

/**
 * ============================
 * LOGIN
 * ============================
 */
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),

    password: z.string().min(1, "Password is required"),
  }),
});

/**
 * ============================
 * FORGOT PASSWORD
 * ============================
 */
export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
  }),
});

/**
 * ============================
 * RESET PASSWORD
 * ============================
 */
export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(10, "Invalid reset token"),

    newPassword: z.string().min(6, "Password must be at least 6 characters"),
  }),
});
