
import express from "express";

import {
  getInstructorDashboard,
  getStudentDashboard,
} from "../controllers/dashboardController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Instructor dashboard
router.get("/instructor", protect, getInstructorDashboard);

// Student dashboard
router.get("/student", protect, getStudentDashboard);

export default router;
