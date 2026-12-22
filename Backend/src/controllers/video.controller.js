
import { Readable } from "stream";
import mongoose from "mongoose";

import cloudinary from "../config/cloudinary.js";
import Video from "../models/videoSchema.js";
import Course from "../models/courseSchema.js";

// ======================================
// 1. UPLOAD VIDEO
// ======================================

export const uploadVideo = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, order } = req.body;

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

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    if (
      course.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot upload videos to this course",
      });
    }

    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: "video",
          folder: "e-learning/videos",
        },
        (error, uploadedResult) => {
          if (error) reject(error);
          else resolve(uploadedResult);
        }
      );

      Readable.from(req.file.buffer).pipe(uploadStream);
    });

    const video = await Video.create({
      title: title.trim(),
      description: description || "",
      videoUrl: result.secure_url,
      publicId: result.public_id,
      course: courseId,
      instructor: req.user._id,
      duration: result.duration || 0,
      order: order ? Number(order) : 1,
    });

    return res.status(201).json({
      success: true,
      message: "Video uploaded successfully",
      video,
    });

  } catch (error) {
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

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Fetch all videos belonging to this course
    const videos = await Video.find({
      course: courseId,
    })
      .sort({ order: 1 })
      .select("-publicId");

    return res.status(200).json({
      success: true,
      message: "Course videos fetched successfully",
      totalVideos: videos.length,
      videos,
    });

  } catch (error) {
    console.error("GET COURSE VIDEOS ERROR:", error);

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

    const video = await Video.findById(videoId)
      .select("-publicId");

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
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
  try {
    const { videoId } = req.params;
    const { title, description, order } = req.body;

    // Validate video ID
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid video ID",
      });
    }

    // Find video
    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    // Check ownership
    if (
      video.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this video",
      });
    }

    // Update text fields
    if (title !== undefined) {
      if (!title.trim()) {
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

    // Replace video file if a new file is uploaded
    if (req.file) {
      const result = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: "video",
            folder: "e-learning/videos",
          },
          (error, uploadedResult) => {
            if (error) reject(error);
            else resolve(uploadedResult);
          }
        );

        Readable.from(req.file.buffer).pipe(uploadStream);
      });

      const oldPublicId = video.publicId;

      // Save new video details
      video.videoUrl = result.secure_url;
      video.publicId = result.public_id;
      video.duration = result.duration || 0;

      await video.save();

      // Delete old Cloudinary video after successful save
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
    } else {
      await video.save();
    }

    return res.status(200).json({
      success: true,
      message: "Video updated successfully",
      video,
    });

  } catch (error) {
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

    // Validate video ID
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid video ID",
      });
    }

    // Find video
    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found",
      });
    }

    // Check ownership
    if (
      video.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this video",
      });
    }

    // Delete video from Cloudinary
    if (video.publicId) {
      await cloudinary.uploader.destroy(video.publicId, {
        resource_type: "video",
      });
    }

    // Delete video from MongoDB
    await video.deleteOne();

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
