import express from "express";

import {
  uploadVideo,
  getCourseVideos,
  getSingleVideo,
  updateVideo,
  deleteVideo,
} from "../controllers/video.controller.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

// Instructor/Admin: upload
router.post(
  "/:courseId/upload",
  protect,
  authorizeRoles("instructor", "admin"),
  upload.single("video"),
  uploadVideo
);

// Authenticated student/instructor: list course videos
router.get(
  "/course/:courseId",
  protect,
  getCourseVideos
);

// Authenticated student/instructor: get single video
router.get(
  "/:videoId",
  protect,
  getSingleVideo
);

// Instructor/Admin: update
router.put(
  "/:videoId",
  protect,
  authorizeRoles("instructor", "admin"),
  upload.single("video"),
  updateVideo
);

// Instructor/Admin: delete
router.delete(
  "/:videoId",
  protect,
  authorizeRoles("instructor", "admin"),
  deleteVideo
);

export default router;