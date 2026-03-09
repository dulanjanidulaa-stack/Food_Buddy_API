import { Op } from "sequelize";
import User from "../models/User.js";
import AppError from "../util/AppError.js";
import { successResponse, successMessage } from "../util/response.js";
import fs from "fs";
import path from "path";

/**
 * ============================
 * ADMIN: Search users
 * ============================
 * GET /api/users/search?q=
 */
export const searchUsers = async (req, res, next) => {
  try {
    const { find } = req.query;

    if (!find || find.trim() === "") {
      const users = await User.findAll();
      return successResponse(res, users);
    }

    const users = await User.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.like]: `%${find}%` } },
          { email: { [Op.like]: `%${find}%` } },
        ],
      },
      order: [["createdAt", "ASC"]],
    });

    successResponse(res, users);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Activate / Deactivate user
 * ============================
 * PATCH /api/users/:id/status
 */
export const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { active } = req.query;

    // Prevent admin from disabling self
    if (Number(id) === req.user.id) {
      throw new AppError("You cannot change your own status", 400);
    }

    const user = await User.findByPk(id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    user.is_active = active;
    await user.save();

    successResponse(res, {
      id: user.id,
      is_active: user.is_active,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * USER: Update own profile
 * ============================
 * PUT /api/users/me
 */
export const updateMyProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);

    if (!user) {
      throw new AppError("User not found", 404);
    }

    const { name, phone, address } = req.body;

    user.name = name ?? user.name;
    user.phone = phone ?? user.phone;
    user.address = address ?? user.address;

    await user.save();

    successResponse(res, {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      address: user.address,
      role: user.role,
      profile_image: user.profile_image,
      is_active: user.is_active,
    });
  } catch (error) {
    next(error);
  }
};

/** ============================
 * USER: Upload profile picture
 * ============================
 * POST /api/users/me/profile-pic
 */
export const uploadProfilePic = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError("Image file is required", 400);
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    /**
     * Remove old image if exists
     */
    if (user.profile_image) {
      const oldPath = path.join(process.cwd(), user.profile_image);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    /**
     * Save new image path
     */
    user.profile_image = `/uploads/profile/${req.file.filename}`;
    await user.save();

    successResponse(res, {
      user: user,
    });
  } catch (error) {
    next(error);
  }
};
