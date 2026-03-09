import express from "express";
import {
  generateShoppingList,
  getShoppingHistory,
  getShoppingListById,
  exportShoppingListPDF,
} from "../controller/shoppingController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/generate/:recipeId", authMiddleware, generateShoppingList);
router.get("/history", authMiddleware, getShoppingHistory);
router.get("/history/:id", authMiddleware, getShoppingListById);
router.get("/history/:id/pdf", authMiddleware, exportShoppingListPDF);

export default router;
