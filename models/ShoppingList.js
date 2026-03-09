import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ShoppingList = sequelize.define("ShoppingList", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
});

export default ShoppingList;
