import sequelize from "../config/database.js";
import Recipe from "../models/Recipe.js";
import RecipeIngredient from "../models/RecipeIngredient.js";
import Ingredient from "../models/Ingredient.js";
import UserPantry from "../models/UserPantry.js";
import ShoppingList from "../models/ShoppingList.js";
import ShoppingListItem from "../models/ShoppingListItem.js";
import AppError from "../util/AppError.js";
import { successResponse } from "../util/response.js";
import { generateShoppingListPDF } from "../util/pdfGenerator.js";

/**
 * ============================
 * Generate & save shopping list
 * ============================
 */
export const generateShoppingList = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const userId = req.user.id;
    const { recipeId } = req.params;

    if (!recipeId) {
      throw new AppError("recipeId is required", 400);
    }

    // 1. Load pantry
    const pantry = await UserPantry.findAll({
      where: { user_id: userId },
      transaction,
    });

    const pantryMap = {};
    pantry.forEach((p) => {
      pantryMap[p.ingredient_id] = p.quantity;
    });

    // 2. Load recipe
    const recipe = await Recipe.findOne({
      where: { id: recipeId },
      include: [
        {
          model: RecipeIngredient,
          include: [Ingredient],
        },
      ],
      transaction,
    });

    if (!recipe) {
      throw new AppError("Recipe not found", 404);
    }

    const shoppingMap = {};

    // 3. Build missing-items-only shopping list
    for (const ri of recipe.RecipeIngredients) {
      if (ri.optional_flag) continue;

      const pantryQty = pantryMap[ri.ingredient_id] || 0;
      const missingQty = ri.quantity - pantryQty;

      if (missingQty > 0) {
        shoppingMap[ri.ingredient_id] = {
          ingredient_id: ri.ingredient_id,
          name: ri.Ingredient.name,
          unit: ri.unit,
          quantity: missingQty,
        };
      }
    }

    const shoppingList = Object.values(shoppingMap);

    // 4. Save snapshot
    const list = await ShoppingList.create(
      {
        user_id: userId,
        recipe_id: recipeId, // optional if column exists
      },
      { transaction }
    );

    for (const item of shoppingList) {
      await ShoppingListItem.create(
        {
          shopping_list_id: list.id,
          ingredient_id: item.ingredient_id,
          quantity: item.quantity,
          unit: item.unit,
        },
        { transaction }
      );
    }

    await transaction.commit();

    successResponse(res, {
      shopping_list_id: list.id,
      recipe: {
        id: recipe.id,
        name: recipe.name,
      },
      totalItems: shoppingList.length,
      shoppingList,
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

/**
 * ============================
 * Get shopping history
 * ============================
 */
export const getShoppingHistory = async (req, res, next) => {
  try {
    const lists = await ShoppingList.findAll({
      where: { user_id: req.user.id },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: ShoppingListItem,
          include: [Ingredient],
        },
      ],
    });

    successResponse(res, lists);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * Get single shopping list
 * ============================
 */
export const getShoppingListById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const list = await ShoppingList.findOne({
      where: {
        id,
        user_id: req.user.id,
      },
      include: [
        {
          model: ShoppingListItem,
          include: [Ingredient],
        },
      ],
    });

    if (!list) {
      throw new AppError("Shopping list not found", 404);
    }

    successResponse(res, list);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * Export shopping list as PDF
 * ============================
 */
export const exportShoppingListPDF = async (req, res, next) => {
  try {
    const { id } = req.params;

    const shoppingList = await ShoppingList.findOne({
      where: {
        id,
        user_id: req.user.id,
      },
      include: [
        {
          model: ShoppingListItem,
          include: [Ingredient],
        },
      ],
    });

    if (!shoppingList) {
      throw new AppError("Shopping list not found", 404);
    }

    const doc = generateShoppingListPDF(shoppingList);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=shopping-list-${id}.pdf`
    );

    doc.pipe(res);
    doc.end();
  } catch (error) {
    next(error);
  }
};
