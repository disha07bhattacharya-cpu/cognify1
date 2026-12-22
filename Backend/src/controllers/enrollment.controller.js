
import mongoose from "mongoose";

import Enrollment from "../models/enrollmentSchema.js";
import Course from "../models/courseSchema.js";

// ======================================
// 1. ENROLL STUDENT IN COURSE
// ======================================

export const enrollStudent = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.user._id;

    // Validate course ID
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    // Find course
    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Check whether course is published
    if (!course.isPublished) {
      return res.status(400).json({
        success: false,
        message: "This course is not available for enrollment",
      });
    }

    // Prevent instructor from enrolling in own course
    if (course.instructor.toString() === studentId.toString()) {
      return res.status(400).json({
        success: false,
        message: "Instructor cannot enroll in their own course",
      });
    }

    // Check existing enrollment
    const existingEnrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
    });

    if (existingEnrollment) {
      return res.status(409).json({
        success: false,
        message: "You are already enrolled in this course",
      });
    }

    // Determine payment status
    if (course.price > 0) {
      return res.status(402).json({
        success: false,
        message: "Payment is required to enroll in this course",
      });
    }

    // Create enrollment for free course
    const enrollment = await Enrollment.create({
      student: studentId,
      course: courseId,
      paymentStatus: "free",
      amountPaid: 0,
    });

    return res.status(201).json({
      success: true,
      message: "Successfully enrolled in free course",
      enrollment,
    });

  } catch (error) {
    console.error("ENROLL STUDENT ERROR:", error);

    // Handle duplicate enrollment index
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You are already enrolled in this course",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Enrollment failed",
    });
  }
};


// ======================================
// 2. GET MY ENROLLED COURSES
// ======================================

export const getMyCourses = async (req, res) => {
  try {
    const studentId = req.user._id;

    const enrollments = await Enrollment.find({
      student: studentId,
    })
      .populate("course")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalCourses: enrollments.length,
      enrollments,
    });

  } catch (error) {
    console.error("GET MY COURSES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch enrolled courses",
    });
  }
};


// ======================================
// 3. CHECK COURSE ENROLLMENT
// ======================================

export const checkEnrollment = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
    });

    return res.status(200).json({
      success: true,
      isEnrolled: !!enrollment,
      enrollment: enrollment || null,
    });

  } catch (error) {
    console.error("CHECK ENROLLMENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to check enrollment",
    });
  }
};
