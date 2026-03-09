import express from "express";
import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controller/categoryController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "../util/validators/categorySchemas.js";

const router = express.Router();

/**
 * PUBLIC
 */
router.get("/", getAllCategories);

/**
 * ADMIN ONLY
 */
router.post(
  "/",
  authMiddleware,
  adminMiddleware,
  validateRequest(createCategorySchema),
  createCategory
);

router.put(
  "/:id",
  authMiddleware,
  adminMiddleware,
  validateRequest(updateCategorySchema),
  updateCategory
);

router.delete("/:id", authMiddleware, adminMiddleware, deleteCategory);

export default router;
