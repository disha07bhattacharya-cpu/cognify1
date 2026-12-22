
import express from "express";

import {
  enrollStudent,
  getMyCourses,
  checkEnrollment,
} from "../controllers/enrollment.controller.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = express.Router();

// Enroll student in a course
router.post(
  "/:courseId",
  protect,
  authorizeRoles("student"),
  enrollStudent
);

// Get all courses enrolled by logged-in student
router.get(
  "/my-courses",
  protect,
  authorizeRoles("student"),
  getMyCourses
);

// Check enrollment status
router.get(
  "/check/:courseId",
  protect,
  authorizeRoles("student"),
  checkEnrollment
);

export default router;
