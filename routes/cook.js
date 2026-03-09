import express from "express";
import { whatCanICook } from "../controller/cookController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/what-can-i-cook", authMiddleware, whatCanICook);

export default router;
