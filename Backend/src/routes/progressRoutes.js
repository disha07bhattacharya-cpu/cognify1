import express from "express";

import {
  markVideoCompleted,
  getCourseProgress,
} from "../controllers/progressController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Mark video as completed
router.post("/complete", protect, markVideoCompleted);

// Get course progress
router.get("/:courseId", protect, getCourseProgress);

export default router;