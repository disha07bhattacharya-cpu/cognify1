
import mongoose from "mongoose";
import Course from "../models/courseSchema.js";

// Helper: safely parse Boolean values
const parseBoolean = (value) => {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
};

// 1. CREATE COURSE
export const createCourse = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      price,
      level,
      thumbnail,
    } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: "Title, description and category are required",
      });
    }

    const coursePrice = Number(price ?? 0);

    if (!Number.isFinite(coursePrice) || coursePrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid course price",
      });
    }

    const course = await Course.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      price: coursePrice,
      level: level || "beginner",
      thumbnail: thumbnail || "",
      instructor: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      course,
    });
  } catch (error) {
    console.error("Create course error:", error);

    return res.status(500).json({
      success: false,
      message: "Course creation failed",
      error: error.message,
    });
  }
};

// 2. GET ALL PUBLISHED COURSES
export const getAllCourses = async (req, res) => {
  try {
    const {
      search,
      category,
      level,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {
      isPublished: true,
    };

    if (search) {
      filter.title = {
        $regex: search,
        $options: "i",
      };
    }

    if (category) {
      filter.category = category;
    }

    if (level) {
      filter.level = level;
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(
      50,
      Math.max(1, Number(limit) || 10)
    );

    const skip = (pageNumber - 1) * limitNumber;

    const courses = await Course.find(filter)
      .populate("instructor", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber);

    const totalCourses = await Course.countDocuments(filter);

    return res.status(200).json({
      success: true,
      totalCourses,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalCourses / limitNumber),
      courses,
    });
  } catch (error) {
    console.error("Get all courses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch courses",
    });
  }
};

// 3. GET INSTRUCTOR COURSES
export const getInstructorCourses = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { instructor: req.user._id };

    const courses = await Course.find(filter)
      .populate("instructor", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalCourses: courses.length,
      courses,
    });
  } catch (error) {
    console.error("Get instructor courses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch instructor courses",
    });
  }
};

// 4. GET SINGLE COURSE
export const getSingleCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const course = await Course.findById(id)
      .populate("instructor", "name email");

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const instructorId = course.instructor?._id || course.instructor;

    const isOwner =
      req.user &&
      instructorId.toString() === req.user._id.toString();

    const isAdmin = req.user?.role === "admin";

    if (!course.isPublished && !isOwner && !isAdmin) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course fetched successfully",
      course,
    });
  } catch (error) {
    console.error("Get single course error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch course",
    });
  }
};

// 5. UPDATE COURSE
export const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const course = await Course.findById(id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Check course ownership
    if (
      course.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this course",
      });
    }

    const {
      title,
      description,
      thumbnail,
      category,
      price,
      level,
      isPublished,
    } = req.body;

    if (title !== undefined) {
      course.title = title.trim();
    }

    if (description !== undefined) {
      course.description = description.trim();
    }

    if (thumbnail !== undefined) {
      course.thumbnail = thumbnail;
    }

    if (category !== undefined) {
      course.category = category.trim();
    }

    if (price !== undefined) {
      const coursePrice = Number(price);

      if (!Number.isFinite(coursePrice) || coursePrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid course price",
        });
      }

      course.price = coursePrice;
    }

    if (level !== undefined) {
      course.level = level;
    }

    // Explicit publish/unpublish handling
    if (isPublished !== undefined) {
      const publishStatus = parseBoolean(isPublished);

      if (publishStatus === null) {
        return res.status(400).json({
          success: false,
          message: "Invalid publish status. Use true or false.",
        });
      }

      course.isPublished = publishStatus;
    }

    await course.save();

    return res.status(200).json({
      success: true,
      message: course.isPublished
        ? "Course published successfully"
        : "Course unpublished successfully",
      course,
    });
  } catch (error) {
    console.error("Update course error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Course update failed",
    });
  }
};

// 6. DELETE COURSE
export const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const course = await Course.findById(id);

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
        message: "You cannot delete this course",
      });
    }

    await Course.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Course deleted successfully",
    });
  } catch (error) {
    console.error("Delete course error:", error);

    return res.status(500).json({
      success: false,
      message: "Course deletion failed",
    });
  }
};
