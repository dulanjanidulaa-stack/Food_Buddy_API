import sequelize from "../config/database.js";
import Recipe from "../models/Recipe.js";
import RecipeIngredient from "../models/RecipeIngredient.js";
import RecipeStep from "../models/RecipeStep.js";
import Ingredient from "../models/Ingredient.js";
import Category from "../models/Category.js";
import AppError from "../util/AppError.js";
import { successResponse, successMessage } from "../util/response.js";
import { Op } from "sequelize";
import fs from "fs";

/**
 * ============================
 * ADMIN: Create recipe
 * ============================
 */
export const createRecipe = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      title,
      description,
      cook_time_minutes,
      category_id,
      ingredients,
      steps,
    } = req.body;

    /**
     * ============================
     * 1. Parse multipart JSON fields
     * ============================
     */
    let parsedIngredients;
    let parsedSteps;

    try {
      parsedIngredients = JSON.parse(ingredients);
      parsedSteps = JSON.parse(steps);
    } catch {
      throw new AppError(
        "Ingredients and steps must be valid JSON arrays",
        400
      );
    }

    if (!Array.isArray(parsedIngredients) || parsedIngredients.length === 0) {
      throw new AppError("Ingredients must be a non-empty array", 400);
    }

    if (!Array.isArray(parsedSteps) || parsedSteps.length === 0) {
      throw new AppError("Steps must be a non-empty array", 400);
    }

    /**
     * ============================
     * 2. Validate category
     * ============================
     */
    const category = await Category.findByPk(category_id);
    if (!category) {
      throw new AppError("Invalid category", 400);
    }

    /**
     * ============================
     * 3. Validate ingredient references
     * ============================
     */
    const ingredientIds = parsedIngredients.map((i) => i.ingredient_id);

    const existingIngredients = await Ingredient.findAll({
      where: { id: ingredientIds },
      attributes: ["id"],
    });

    const existingIds = existingIngredients.map((i) => i.id);
    const missingIds = ingredientIds.filter((id) => !existingIds.includes(id));

    if (missingIds.length > 0) {
      throw new AppError("Some ingredients do not exist", 400, {
        missingIngredientIds: missingIds,
      });
    }

    /**
     * ============================
     * 4. Create recipe
     * ============================
     */
    const recipe = await Recipe.create(
      {
        title,
        description,
        cook_time_minutes: Number(cook_time_minutes),
        category_id,
        image: req.file ? `uploads/recipe/${req.file.filename}` : null,
        created_by: req.user.id,
      },
      { transaction }
    );

    /**
     * ============================
     * 5. Create recipe ingredients
     * ============================
     */
    for (const item of parsedIngredients) {
      await RecipeIngredient.create(
        {
          recipe_id: recipe.id,
          ingredient_id: item.ingredient_id,
          quantity: item.quantity,
          unit: item.unit,
          optional_flag: item.optional_flag || false,
        },
        { transaction }
      );
    }

    /**
     * ============================
     * 6. Create recipe steps
     * ============================
     */
    for (let i = 0; i < parsedSteps.length; i++) {
      await RecipeStep.create(
        {
          recipe_id: recipe.id,
          step_number: i + 1,
          instruction: parsedSteps[i],
        },
        { transaction }
      );
    }

    await transaction.commit();

    /**
     * ============================
     * 7. Return full recipe
     * ============================
     */
    const fullRecipe = await Recipe.findByPk(recipe.id, {
      include: [
        { model: Category },
        {
          model: RecipeIngredient,
          include: [{ model: Ingredient }],
        },
        {
          model: RecipeStep,
          separate: true,
          order: [["step_number", "ASC"]],
        },
      ],
    });

    successResponse(res, fullRecipe, 201);
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

/**
 * ============================
 * PUBLIC: Get all recipes
 * ============================
 */
export const getAllRecipes = async (req, res, next) => {
  try {
    const recipes = await Recipe.findAll({
      attributes: ["id", "image", "title", "description", "cook_time_minutes"],
      include: [{ model: Category }],
      order: [["createdAt", "DESC"]],
    });

    successResponse(res, recipes);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * PUBLIC: Get recipe by ID
 * ============================
 */
export const getRecipeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const recipe = await Recipe.findByPk(id, {
      include: [
        { model: Category },
        {
          model: RecipeIngredient,
          include: [{ model: Ingredient }],
        },
        {
          model: RecipeStep,
          separate: true,
          order: [["step_number", "ASC"]],
        },
      ],
    });

    if (!recipe) {
      throw new AppError("Recipe not found", 404);
    }

    successResponse(res, recipe);
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Update recipe
 * ============================
 */
export const updateRecipe = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const {
      title,
      description,
      cook_time_minutes,
      category_id,
      ingredients,
      steps,
    } = req.body;

    const recipe = await Recipe.findByPk(id, { transaction });
    if (!recipe) {
      throw new AppError("Recipe not found", 404);
    }

    /**
     * ============================
     * 1. Parse JSON fields (if provided)
     * ============================
     */
    let parsedIngredients = null;
    let parsedSteps = null;

    if (ingredients !== undefined) {
      try {
        parsedIngredients = JSON.parse(ingredients);
        if (!Array.isArray(parsedIngredients)) {
          throw new Error();
        }
      } catch {
        throw new AppError("Ingredients must be a valid JSON array", 400);
      }
    }

    if (steps !== undefined) {
      try {
        parsedSteps = JSON.parse(steps);
        if (!Array.isArray(parsedSteps)) {
          throw new Error();
        }
      } catch {
        throw new AppError("Steps must be a valid JSON array", 400);
      }
    }

    /**
     * ============================
     * 2. Validate category (if provided)
     * ============================
     */
    if (category_id !== undefined) {
      const category = await Category.findByPk(Number(category_id));
      if (!category) {
        throw new AppError("Invalid category", 400);
      }
      recipe.category_id = Number(category_id);
    }

    /**
     * ============================
     * 3. Handle image replacement
     * ============================
     */
    if (req.file) {
      if (recipe.image && fs.existsSync(recipe.image)) {
        fs.unlinkSync(recipe.image);
      }
      recipe.image = `uploads/recipe/${req.file.filename}`;
    }

    /**
     * ============================
     * 4. Update scalar fields
     * ============================
     */
    if (title !== undefined) recipe.title = title;
    if (description !== undefined) recipe.description = description;
    if (cook_time_minutes !== undefined) {
      recipe.cook_time_minutes = Number(cook_time_minutes);
    }

    await recipe.save({ transaction });

    /**
     * ============================
     * 5. Update ingredients (FULL REPLACE)
     * ============================
     */
    if (parsedIngredients) {
      const ingredientIds = parsedIngredients.map((i) => i.ingredient_id);

      const existingIngredients = await Ingredient.findAll({
        where: { id: ingredientIds },
        attributes: ["id"],
      });

      const existingIds = existingIngredients.map((i) => i.id);
      const missingIds = ingredientIds.filter(
        (id) => !existingIds.includes(id)
      );

      if (missingIds.length > 0) {
        throw new AppError("Some ingredients do not exist", 400, {
          missingIngredientIds: missingIds,
        });
      }

      await RecipeIngredient.destroy({
        where: { recipe_id: recipe.id },
        transaction,
      });

      for (const item of parsedIngredients) {
        await RecipeIngredient.create(
          {
            recipe_id: recipe.id,
            ingredient_id: item.ingredient_id,
            quantity: item.quantity,
            unit: item.unit,
            optional_flag: item.optional_flag || false,
          },
          { transaction }
        );
      }
    }

    /**
     * ============================
     * 6. Update steps (FULL REPLACE)
     * ============================
     */
    if (parsedSteps) {
      await RecipeStep.destroy({
        where: { recipe_id: recipe.id },
        transaction,
      });

      for (let i = 0; i < parsedSteps.length; i++) {
        await RecipeStep.create(
          {
            recipe_id: recipe.id,
            step_number: i + 1,
            instruction: parsedSteps[i],
          },
          { transaction }
        );
      }
    }

    await transaction.commit();

    /**
     * ============================
     * 7. Return updated recipe
     * ============================
     */
    const updatedRecipe = await Recipe.findByPk(recipe.id, {
      include: [
        { model: Category },
        {
          model: RecipeIngredient,
          include: [{ model: Ingredient }],
        },
        {
          model: RecipeStep,
          separate: true,
          order: [["step_number", "ASC"]],
        },
      ],
    });

    successResponse(res, updatedRecipe);
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

/**
 * ============================
 * ADMIN: Delete recipe
 * ============================
 */
export const deleteRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;

    const recipe = await Recipe.findByPk(id);
    if (!recipe) {
      throw new AppError("Recipe not found", 404);
    }

    await RecipeIngredient.destroy({ where: { recipe_id: id } });
    await RecipeStep.destroy({ where: { recipe_id: id } });
    await recipe.destroy();

    successMessage(res, "Recipe deleted successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * ============================
 * PUBLIC: Search recipes
 * ============================
 */
export const searchRecipes = async (req, res, next) => {
  try {
    const { q, category_id, max_time, ingredient_ids } = req.query;

    /**
     * Guard: at least one filter required
     */
    if (!q && !category_id && !max_time && !ingredient_ids) {
      return successResponse(res, []);
    }

    /**
     * Base where clause
     */
    const where = {};

    if (q) {
      where[Op.or] = [
        { title: { [Op.like]: `%${q}%` } },
        { description: { [Op.like]: `%${q}%` } },
      ];
    }

    if (category_id) {
      where.category_id = category_id;
    }

    if (max_time) {
      where.cook_time_minutes = {
        [Op.lte]: Number(max_time),
      };
    }

    /**
     * Ingredient filter
     */
    let ingredientFilter = {};
    if (ingredient_ids) {
      const ids = ingredient_ids
        .split(",")
        .map((id) => Number(id))
        .filter(Boolean);

      ingredientFilter = {
        ingredient_id: {
          [Op.in]: ids,
        },
      };
    }

    /**
     * Query
     */
    const recipes = await Recipe.findAll({
      where,
      include: [
        { model: Category },
        {
          model: RecipeIngredient,
          where: ingredient_ids ? ingredientFilter : undefined,
          required: Boolean(ingredient_ids),
          include: [{ model: Ingredient }],
        },
      ],
      distinct: true,
      order: [["createdAt", "DESC"]],
    });

    successResponse(res, recipes);
  } catch (error) {
    next(error);
  }
};
