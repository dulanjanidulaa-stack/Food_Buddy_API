import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ShoppingListItem = sequelize.define("ShoppingListItem", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  shopping_list_id: { type: DataTypes.INTEGER, allowNull: false },
  ingredient_id: { type: DataTypes.INTEGER, allowNull: false },
  quantity: { type: DataTypes.DECIMAL, allowNull: false },
  unit: { type: DataTypes.STRING, allowNull: false },
});

export default ShoppingListItem;
