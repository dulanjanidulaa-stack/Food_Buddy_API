import User from "../models/User.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { Op } from "sequelize";

import { generateToken } from "../util/jwt.js";
import AppError from "../util/AppError.js";
import { successResponse, successMessage } from "../util/response.js";
import { sendEmail } from "../util/email.js";
import { resetPasswordTemplate } from "../util/emailTemplates/resetPassword.js";

/**
 * ============================
 * LOGIN
 * ============================
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    /**
     * IMPORTANT:
     * Password is excluded by defaultScope
     * so we must use scope("withPassword")
     */
    const user = await User.scope("withPassword").findOne({
      where: { email },
    });

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    /**
     * Check account status
     */
    if (!user.is_active) {
      throw new AppError("Account is deactivated. Contact admin.", 403);
    }

    /**
     * Compare password
     */
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      throw new AppError("Invalid email or password", 401);
    }

    /**
     * Generate JWT
     */
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    /**
     * Success response
     */
    successResponse(res, {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        profile_image: user.profile_image,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * REGISTER
 * ============================
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, address } = req.body;

    /**
     * Check duplicate email
     */
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      throw new AppError("Email already registered", 409);
    }

    /**
     * Enforce single admin rule
     */
    if (role === "admin") {
      const adminExists = await User.findOne({ where: { role: "admin" } });
      if (adminExists) {
        throw new AppError(
          "Admin account already exists. Only one admin allowed.",
          403
        );
      }
    }

    /**
     * Hash password
     */
    const hashedPassword = await bcrypt.hash(password, 10);

    /**
     * Create user
     */
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "user",
      phone,
      address,
    });

    /**
     * Generate JWT
     */
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    successResponse(
      res,
      {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          address: user.address,
        },
      },
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * FORGOT PASSWORD
 * ============================
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });

    /**
     * Do NOT reveal user existence
     */
    if (!user) {
      return successMessage(
        res,
        "Please check your email for password reset instructions"
      );
    }

    /**
     * Generate token
     */
    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.reset_password_token = hashedToken;
    user.reset_password_expires = Date.now() + 15 * 60 * 1000;
    await user.save();

    /**
     * Build reset URL
     */
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${rawToken}`;

    /**
     * Send email
     */
    await sendEmail({
      to: user.email,
      subject: "CookMate Password Reset",
      html: resetPasswordTemplate({
        name: user.name,
        resetUrl,
      }),
    });

    successMessage(
      res,
      "Please check your email for password reset instructions"
    );
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * RESET PASSWORD
 * ============================
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    /**
     * Hash incoming token
     */
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    /**
     * Find valid reset token
     */
    const user = await User.scope("withPassword").findOne({
      where: {
        reset_password_token: hashedToken,
        reset_password_expires: {
          [Op.gt]: Date.now(),
        },
      },
    });

    if (!user) {
      throw new AppError("Invalid or expired reset token", 400);
    }

    /**
     * Update password
     */
    user.password = await bcrypt.hash(newPassword, 10);
    user.reset_password_token = null;
    user.reset_password_expires = null;

    await user.save();

    successMessage(res, "Password reset successful");
  } catch (error) {
    next(error);
  }
};
