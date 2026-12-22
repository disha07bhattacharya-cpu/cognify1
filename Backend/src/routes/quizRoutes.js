
import express from "express";

import {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
} from "../controllers/quizController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create Quiz
router.post("/", protect, createQuiz);

// Get All Quizzes
router.get("/", protect, getQuizzes);

// Get Single Quiz
router.get("/:id", protect, getQuizById);

// Update Quiz
router.put("/:id", protect, updateQuiz);

// Delete Quiz
router.delete("/:id", protect, deleteQuiz);

export default router;
