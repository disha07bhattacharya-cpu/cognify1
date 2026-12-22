
import { Readable } from "stream";
import mongoose from "mongoose";

import cloudinary from "../config/cloudinary.js";
import Video from "../models/videoSchema.js";
import Course from "../models/courseSchema.js";
import Enrollment from "../models/enrollmentSchema.js";

// ======================================
// HELPER: UPLOAD VIDEO TO CLOUDINARY
// ======================================

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "video",
        folder: "e-learning/videos",
      },
      (error, uploadedResult) => {
        if (error) {
          reject(error);
        } else {
          resolve(uploadedResult);
        }
      }
    );

    Readable.from(buffer).pipe(uploadStream);
  });
};

// ======================================
// HELPER: CHECK COURSE OWNERSHIP
// ======================================

const isCourseInstructor = (course, user) => {
  return (
    course.instructor.toString() === user._id.toString() ||
    user.role === "admin"
  );
};

// ======================================
// HELPER: CHECK PUBLISH STATUS
// ======================================

const parsePublishStatus = (value) => {
  if (value === undefined) return undefined;

  if (value === true || value === "true") return true;

  if (value === false || value === "false") return false;

  return null;
};

// ======================================
// 1. UPLOAD VIDEO
// ======================================

export const uploadVideo = async (req, res) => {
  let uploadedPublicId = null;

  try {
    const { courseId } = req.params;

    const {
      title,
      description,
      order,
      isPublished,
    } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a video",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Video title is required",
      });
    }

    const parsedOrder = order === undefined ? 1 : Number(order);

    if (!Number.isInteger(parsedOrder) || parsedOrder < 1) {
      return res.status(400).json({
        success: false,
        message: "Order must be a positive integer",
      });
    }

    const publishStatus = parsePublishStatus(isPublished);

    if (publishStatus === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid publish status",
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    if (!isCourseInstructor(course, req.user)) {
      return res.status(403).json({
        success: false,
        message: "You cannot upload videos to this course",
      });
    }

    const result = await uploadToCloudinary(req.file.buffer);

    uploadedPublicId = result.public_id;

    const video = await Video.create({
      title: title.trim(),
      description: description || "",
      videoUrl: result.secure_url,
      publicId: result.public_id,
      course: courseId,
      instructor: req.user._id,
      duration: result.duration || 0,
      order: parsedOrder,
      isPublished: publishStatus ?? false,
    });

    return res.status(201).json({
      success: true,
      message: "Video uploaded successfully",
      video,
    });
  } catch (error) {
    // Clean up uploaded Cloudinary asset if database creation fails.
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId, {
          resource_type: "video",
        });
      } catch (cleanupError) {
        console.error("CLOUDINARY CLEANUP ERROR:", cleanupError);
      }
    }

    console.error("VIDEO UPLOAD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Video upload failed",
    });
  }
};

// ======================================
// 2. GET ALL VIDEOS OF A COURSE
// ======================================


export const getCourseVideos = async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const isInstructor = isCourseInstructor(course, req.user);

    // Students cannot access unpublished courses.
    if (!isInstructor && !course.isPublished) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Require enrollment only for paid courses.
    if (!isInstructor && course.price > 0) {
      const enrollment = await Enrollment.findOne({
        course: courseId,
        student: req.user._id,
      });

      if (!enrollment) {
        return res.status(403).json({
          success: false,
          message: "Please enroll in this paid course first",
        });
      }
    }

    // Students see published videos only.
    const filter = {
      course: courseId,
    };

    if (!isInstructor) {
      filter.isPublished = true;
    }

    const videos = await Video.find(filter)
      .sort({ order: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      videos,
    });
  } catch (error) {
    console.error("Get course videos error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch course videos",
    });
  }
};


// ======================================
// 3. GET SINGLE VIDEO
// ======================================


export const getSingleVideo = async (req, res) => {
  try {
    const { videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid video ID",
      });
    }

    const video = await Video.findById(videoId).select("-publicId");

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    const course = await Course.findById(video.course);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const isInstructor = isCourseInstructor(course, req.user);

    // Students can only access published courses and videos.
    if (!isInstructor) {
      if (!course.isPublished || !video.isPublished) {
        return res.status(404).json({
          success: false,
          message: "Video not found",
        });
      }

      // Free courses do not require enrollment.
      // Paid courses require an enrollment record.
      if (Number(course.price) > 0) {
        const enrollment = await Enrollment.findOne({
          course: course._id,
          student: req.user._id,
          paymentStatus: "paid",
        });

        if (!enrollment) {
          return res.status(403).json({
            success: false,
            message: "Please enroll in this paid course first",
          });
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: "Video fetched successfully",
      video,
    });
  } catch (error) {
    console.error("GET SINGLE VIDEO ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch video",
    });
  }
};

// ======================================
// 4. UPDATE VIDEO
// ======================================

export const updateVideo = async (req, res) => {
  let uploadedPublicId = null;

  try {
    const { videoId } = req.params;

    const {
      title,
      description,
      order,
      isPublished,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid video ID",
      });
    }

    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    if (
      video.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this video",
      });
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Video title cannot be empty",
        });
      }

      video.title = title.trim();
    }

    if (description !== undefined) {
      video.description = description;
    }

    if (order !== undefined) {
      const parsedOrder = Number(order);

      if (!Number.isInteger(parsedOrder) || parsedOrder < 1) {
        return res.status(400).json({
          success: false,
          message: "Order must be a positive integer",
        });
      }

      video.order = parsedOrder;
    }

    if (isPublished !== undefined) {
      const publishStatus = parsePublishStatus(isPublished);

      if (publishStatus === null) {
        return res.status(400).json({
          success: false,
          message: "Invalid publish status",
        });
      }

      video.isPublished = publishStatus;
    }

    let oldPublicId = null;

    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer);

      uploadedPublicId = result.public_id;

      oldPublicId = video.publicId;

      video.videoUrl = result.secure_url;
      video.publicId = result.public_id;
      video.duration = result.duration || 0;
    }

    await video.save();

    // Delete old video only after the database update succeeds.
    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId, {
          resource_type: "video",
        });
      } catch (cloudinaryError) {
        console.error(
          "OLD VIDEO DELETE ERROR:",
          cloudinaryError.message
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Video updated successfully",
      video,
    });
  } catch (error) {
    // Avoid leaving an uploaded asset behind when the update fails.
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId, {
          resource_type: "video",
        });
      } catch (cleanupError) {
        console.error("CLOUDINARY CLEANUP ERROR:", cleanupError);
      }
    }

    console.error("UPDATE VIDEO ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update video",
    });
  }
};

// ======================================
// 5. DELETE VIDEO
// ======================================

export const deleteVideo = async (req, res) => {
  try {
    const { videoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid video ID",
      });
    }

    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    if (
      video.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this video",
      });
    }

    // Delete database record first, then clean up Cloudinary.
    const publicId = video.publicId;

    await video.deleteOne();

    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId, {
          resource_type: "video",
        });
      } catch (cloudinaryError) {
        console.error(
          "CLOUDINARY DELETE ERROR:",
          cloudinaryError.message
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Video deleted successfully",
    });
  } catch (error) {
    console.error("DELETE VIDEO ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete video",
    });
  }
};
