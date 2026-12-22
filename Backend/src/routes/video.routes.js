
import express from "express";

import { uploadVideo,getCourseVideos,getSingleVideo,updateVideo,deleteVideo } from "../controllers/video.controller.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

// UPLOAD VIDEO
router.post(
  "/:courseId/upload",
  protect,
  authorizeRoles("instructor", "admin"),
  upload.single("video"),
  uploadVideo
);

router.get(
  "/course/:courseId",
  getCourseVideos
);


router.get("/:videoId", getSingleVideo);


// Update video
router.put(
  "/:videoId",
  protect,
  authorizeRoles("instructor", "admin"),
  upload.single("video"),
  updateVideo
);

// Delete video
router.delete(
  "/:videoId",
  protect,
  authorizeRoles("instructor", "admin"),
  deleteVideo
);



export default router;
