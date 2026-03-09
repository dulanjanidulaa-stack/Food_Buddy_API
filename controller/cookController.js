import Recipe from "../models/Recipe.js";
import RecipeIngredient from "../models/RecipeIngredient.js";
import Ingredient from "../models/Ingredient.js";
import UserPantry from "../models/UserPantry.js";
import { successResponse } from "../util/response.js";

export const whatCanICook = async (req, res, next) => {
  try {
    /**
     * ============================
     * 1. Load user pantry
     * ============================
     */
    const pantry = await UserPantry.findAll({
      where: { user_id: req.user.id },
    });

    const pantryMap = {};
    pantry.forEach((p) => {
      pantryMap[p.ingredient_id] = p;
    });

    /**
     * ============================
     * 2. Load recipes + ingredients
     * ============================
     */
    const recipes = await Recipe.findAll({
      include: [
        {
          model: RecipeIngredient,
          include: [Ingredient],
        },
      ],
    });

    const cookable = [];
    const almostCookable = [];

    /**
     * ============================
     * 3. Evaluate recipes
     * ============================
     */
    for (const recipe of recipes) {
      const missing = [];
      const insufficient = [];

      const requiredIngredients = recipe.RecipeIngredients.filter(
        (i) => !i.optional_flag
      );

      for (const ri of requiredIngredients) {
        const pantryItem = pantryMap[ri.ingredient_id];

        if (!pantryItem) {
          missing.push({
            ingredient_id: ri.ingredient_id,
            name: ri.Ingredient.name,
            required: ri.quantity,
            unit: ri.unit,
          });
          continue;
        }

        if (pantryItem.quantity < ri.quantity) {
          insufficient.push({
            ingredient_id: ri.ingredient_id,
            name: ri.Ingredient.name,
            required: ri.quantity,
            available: pantryItem.quantity,
            unit: ri.unit,
          });
        }
      }

      /**
       * ============================
       * 4. Calculate match score
       * ============================
       */
      const totalRequired = requiredIngredients.length;
      const matched = totalRequired - missing.length - insufficient.length;

      const score =
        totalRequired === 0 ? 100 : Math.round((matched / totalRequired) * 100);

      /**
       * ============================
       * 5. Categorize recipe
       * ============================
       */
      if (missing.length === 0 && insufficient.length === 0) {
        cookable.push({
          recipe_id: recipe.id,
          title: recipe.title,
          cook_time_minutes: recipe.cook_time_minutes,
          score,
        });
      } else if (score >= 40) {
        almostCookable.push({
          recipe_id: recipe.id,
          title: recipe.title,
          score,
          missing,
          insufficient,
        });
      }
    }

    /**
     * ============================
     * 6. Sort by best match
     * ============================
     */
    cookable.sort((a, b) => b.score - a.score);
    almostCookable.sort((a, b) => b.score - a.score);

    /**
     * ============================
     * 7. Standard response
     * ============================
     */
    successResponse(res, {
      cookable,
      almostCookable,
    });
  } catch (error) {
    next(error);
  }
};
