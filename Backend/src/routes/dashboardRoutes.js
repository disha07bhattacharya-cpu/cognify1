import express from "express";

import { getInstructorDashboard } from "../controllers/dashboardController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get instructor dashboard
router.get("/instructor", protect, getInstructorDashboard);

export default router;