import { Sequelize } from "sequelize";
import dotenv from "dotenv";

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: "mysql",

    // Disable SQL logs
    logging: false,

    // Connection pool (VERY important)
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },

    // Fix timezone issues
    timezone: "+05:30", // Sri Lanka
    dialectOptions: {
      dateStrings: true,
      typeCast: true,
    },

    define: {
      timestamps: true,
      underscored: false,
    },
  }
);

export default sequelize;
