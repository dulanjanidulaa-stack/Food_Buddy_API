import multer from "multer";
import path from "path";
import fs from "fs";
import AppError from "../util/AppError.js";

/**
 * ============================
 * Upload directories
 * ============================
 */
const PROFILE_DIR = "uploads/profile";
const RECIPE_DIR = "uploads/recipe";

[PROFILE_DIR, RECIPE_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

/**
 * ============================
 * Storage factory
 * ============================
 */
const storageFactory = (type) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, type === "recipe" ? RECIPE_DIR : PROFILE_DIR);
    },

    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const prefix = type === "recipe" ? "recipe" : "user";
      const id = req.user?.id || "system";
      cb(null, `${prefix}_${id}_${Date.now()}${ext}`);
    },
  });

/**
 * ============================
 * File filter (IMAGES ONLY)
 * ============================
 */
const imageFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith("image/")) {
    cb(new AppError("Only image files are allowed", 400));
  } else {
    cb(null, true);
  }
};

/**
 * ============================
 * Multer instances
 * ============================
 */
export const uploadProfileImage = multer({
  storage: storageFactory("profile"),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

export const uploadRecipeImage = multer({
  storage: storageFactory("recipe"),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
