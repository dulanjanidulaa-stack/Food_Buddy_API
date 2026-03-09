import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";

import sequelize from "./config/database.js";
import { corsOptions } from "./config/cors.js";

// Routes
import authRoutes from "./routes/auth.js";
import ingredientRoutes from "./routes/ingredients.js";
import recipeRoutes from "./routes/recipes.js";
import pantryRoutes from "./routes/pantry.js";
import cookRoutes from "./routes/cook.js";
import shoppingRoutes from "./routes/shopping.js";
import categoryRoutes from "./routes/categories.js";
import userRoutes from "./routes/users.js";

// Models
import User from "./models/User.js";
import Ingredient from "./models/Ingredient.js";
import Recipe from "./models/Recipe.js";
import RecipeIngredient from "./models/RecipeIngredient.js";
import RecipeStep from "./models/RecipeStep.js";
import UserPantry from "./models/UserPantry.js";
import ShoppingList from "./models/ShoppingList.js";
import ShoppingListItem from "./models/ShoppingListItem.js";
import Category from "./models/Category.js";

// Error handling
import { errorMiddleware } from "./middleware/errorMiddleware.js";
import AppError from "./util/AppError.js";

const app = express();

/**
 * ============================
 * Path Helpers (ESM fix)
 * ============================
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * ============================
 * Global Middlewares
 * ============================
 */
app.use(helmet()); // Security headers
app.use(cors(corsOptions));
app.use(express.json());
app.use(morgan("dev"));

/**
 * ============================
 * Static Files
 * ============================
 * - Profile images
 * - Shopping list PDFs
 */
app.use(
  "/api/uploads",
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(path.join(__dirname, "uploads"))
);

/**
 * ============================
 * Sequelize Relationships
 * ============================
 */

// User ↔ Recipe
User.hasMany(Recipe, { foreignKey: "created_by" });
Recipe.belongsTo(User, { foreignKey: "created_by" });

// Category ↔ Recipe
Category.hasMany(Recipe, { foreignKey: "category_id" });
Recipe.belongsTo(Category, { foreignKey: "category_id" });

// Recipe ↔ RecipeIngredient
Recipe.hasMany(RecipeIngredient, { foreignKey: "recipe_id" });
RecipeIngredient.belongsTo(Recipe, { foreignKey: "recipe_id" });

// Ingredient ↔ RecipeIngredient
Ingredient.hasMany(RecipeIngredient, { foreignKey: "ingredient_id" });
RecipeIngredient.belongsTo(Ingredient, { foreignKey: "ingredient_id" });

// Recipe ↔ RecipeStep
Recipe.hasMany(RecipeStep, { foreignKey: "recipe_id" });
RecipeStep.belongsTo(Recipe, { foreignKey: "recipe_id" });

// User ↔ Pantry
User.hasMany(UserPantry, { foreignKey: "user_id" });
UserPantry.belongsTo(User, { foreignKey: "user_id" });

// Ingredient ↔ Pantry
Ingredient.hasMany(UserPantry, { foreignKey: "ingredient_id" });
UserPantry.belongsTo(Ingredient, { foreignKey: "ingredient_id" });

// User ↔ ShoppingList
User.hasMany(ShoppingList, { foreignKey: "user_id" });
ShoppingList.belongsTo(User, { foreignKey: "user_id" });

// ShoppingList ↔ ShoppingListItem
ShoppingList.hasMany(ShoppingListItem, {
  foreignKey: "shopping_list_id",
});
ShoppingListItem.belongsTo(ShoppingList, {
  foreignKey: "shopping_list_id",
});

// Ingredient ↔ ShoppingListItem
Ingredient.hasMany(ShoppingListItem, {
  foreignKey: "ingredient_id",
});
ShoppingListItem.belongsTo(Ingredient, {
  foreignKey: "ingredient_id",
});

/**
 * ============================
 * Database Sync
 * ============================
 */
sequelize
  .sync()
  .then(() => console.log("✅ Database synced successfully"))
  .catch((err) => console.error("❌ DB sync error:", err));

/**
 * ============================
 * Routes
 * ============================
 */
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/ingredients", ingredientRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/pantry", pantryRoutes);
app.use("/api/cook", cookRoutes);
app.use("/api/shop", shoppingRoutes);

/**
 * ============================
 * Health Check
 * ============================
 */
app.get("/health", (req, res) => {
  res.json({ status: "OK", uptime: process.uptime() });
});

/**
 * ============================
 * 404 Handler
 * ============================
 */
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
});

/**
 * ============================
 * Global Error Handler
 * ============================
 */
app.use(errorMiddleware);

export default app;
