import express from "express";

import {
  searchUsers,
  toggleUserStatus,
  updateMyProfile,
  uploadProfilePic,
} from "../controller/userController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

import {
  updateProfileSchema,
  toggleUserStatusSchema,
} from "../util/validators/userSchemas.js";

import { uploadProfileImage } from "../middleware/upload.js";

const router = express.Router();

/**
 * ============================
 * ADMIN ROUTES
 * ============================
 */

// Search users
router.get("/search", authMiddleware, adminMiddleware, searchUsers);

// Activate / Deactivate user
router.patch(
  "/:id/status",
  authMiddleware,
  adminMiddleware,
  validateRequest(toggleUserStatusSchema),
  toggleUserStatus
);

/**
 * ============================
 * USER ROUTES
 * ============================
 */

// Update own profile
router.put(
  "/me",
  authMiddleware,
  validateRequest(updateProfileSchema),
  updateMyProfile
);

// Upload profile picture
router.post(
  "/me/profile-image",
  authMiddleware,
  uploadProfileImage.single("image"),
  uploadProfilePic
);

export default router;
