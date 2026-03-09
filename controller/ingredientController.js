import Ingredient from "../models/Ingredient.js";
import AppError from "../util/AppError.js";
import { successResponse, successMessage } from "../util/response.js";

/**
 * ============================
 * ADMIN: Create ingredient
 * ============================
 */
export const createIngredient = async (req, res, next) => {
  try {
    const { name, unit } = req.body;

    const exists = await Ingredient.findOne({ where: { name } });
    if (exists) {
      throw new AppError("Ingredient already exists", 409);
    }

    const ingredient = await Ingredient.create({ name, unit });

    successResponse(res, ingredient, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * PUBLIC: Get all ingredients
 * ============================
 */
export const getAllIngredients = async (req, res, next) => {
  try {
    const ingredients = await Ingredient.findAll({
      order: [["name", "ASC"]],
    });

    successResponse(res, ingredients);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Update ingredient
 * ============================
 */
export const updateIngredient = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, unit } = req.body;

    const ingredient = await Ingredient.findByPk(id);
    if (!ingredient) {
      throw new AppError("Ingredient not found", 404);
    }

    ingredient.name = name ?? ingredient.name;
    ingredient.unit = unit ?? ingredient.unit;

    await ingredient.save();

    successResponse(res, ingredient);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Delete ingredient
 * ============================
 */
export const deleteIngredient = async (req, res, next) => {
  try {
    const { id } = req.params;

    const ingredient = await Ingredient.findByPk(id);
    if (!ingredient) {
      throw new AppError("Ingredient not found", 404);
    }

    await ingredient.destroy();

    successMessage(res, "Ingredient deleted successfully");
  } catch (error) {
    next(error);
  }
};
