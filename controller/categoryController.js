import Category from "../models/Category.js";
import AppError from "../util/AppError.js";
import { successResponse, successMessage } from "../util/response.js";

/**
 * ============================
 * PUBLIC: Get all categories
 * ============================
 */
export const getAllCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      order: [["name", "ASC"]],
    });

    successResponse(res, categories);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Create category
 * ============================
 */
export const createCategory = async (req, res, next) => {
  try {
    const { name } = req.query;

    const exists = await Category.findOne({ where: { name } });
    if (exists) {
      throw new AppError("Category already exists", 409);
    }

    const category = await Category.create({ name });

    successResponse(res, category, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Update category
 * ============================
 */
export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name } = req.query;

    const category = await Category.findByPk(id);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    category.name = name;
    await category.save();

    successResponse(res, category);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Delete category
 * ============================
 */
export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    await category.destroy();

    successMessage(res, "Category deleted successfully");
  } catch (error) {
    next(error);
  }
};
