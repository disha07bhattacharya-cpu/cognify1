
import express from "express";

import {
  createCourse,
  getAllCourses,
  getInstructorCourses,
  getSingleCourse,
  updateCourse,
    deleteCourse,
} from "../controllers/course.controller.js";

import { protect } from "../middleware/authMiddleware.js";

import { authorizeRoles } from "../middleware/role.middleware.js";

const router = express.Router();

// CREATE COURSE (Instructor/Admin)
router.post(
  "/create",
  protect,
  authorizeRoles("instructor", "admin"),
  createCourse
);

// GET ALL PUBLISHED COURSES (Public)
router.get(
  "/",
  getAllCourses
);

router.get(
  "/mine",
  protect,
  authorizeRoles("instructor", "admin"),
  getInstructorCourses
);

// GET SINGLE COURSE
router.get("/:id", getSingleCourse);

// UPDATE COURSE
router.put(
  "/:id",
  protect,
  authorizeRoles("instructor", "admin"),
  updateCourse
);

// DELETE COURSE
router.delete(
  "/:id",
  protect,
  authorizeRoles("instructor", "admin"),
  deleteCourse
);

export default router;
