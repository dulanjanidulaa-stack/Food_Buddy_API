import express from "express";
import {
  createRecipe,
  getAllRecipes,
  getRecipeById,
  updateRecipe,
  deleteRecipe,
  searchRecipes,
} from "../controller/recipeController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createRecipeSchema,
  updateRecipeSchema,
} from "../util/validators/recipeSchemas.js";

import { uploadRecipeImage } from "../middleware/upload.js";

const router = express.Router();

/**
 * PUBLIC
 */
router.get("/", getAllRecipes);
router.get("/search", searchRecipes);
router.get("/:id", getRecipeById);

/**
 * ADMIN
 */
router.post(
  "/",
  authMiddleware,
  adminMiddleware,
  uploadRecipeImage.single("image"),
  validateRequest(createRecipeSchema),
  createRecipe
);

router.put(
  "/:id",
  authMiddleware,
  adminMiddleware,
  uploadRecipeImage.single("image"),
  validateRequest(updateRecipeSchema),
  updateRecipe
);

router.delete("/:id", authMiddleware, adminMiddleware, deleteRecipe);

export default router;
