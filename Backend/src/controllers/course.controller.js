
import Course from "../models/courseSchema.js";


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

    // Validate required fields
    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: "Title, description and category are required",
      });
    }

    // Create course
    const course = await Course.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      price: price ?? 0,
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
    return res.status(500).json({
      success: false,
      message: "Course creation failed",
      error: error.message,
    });
  }
};





// 2. GET ALL COURSES
export const getAllCourses = async (req, res) => {
  try {
    const {
      search,
      category,
      level,
      page = 1,
      limit = 10,
    } = req.query;

    // Build filter
    const filter = {
      isPublished: true,
    };

    // Search by title
    if (search) {
      filter.title = {
        $regex: search,
        $options: "i",
      };
    }

    // Filter by category
    if (category) {
      filter.category = category;
    }

    // Filter by level
    if (level) {
      filter.level = level;
    }

    // Pagination
    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(
      50,
      Math.max(1, Number(limit) || 10)
    );

    const skip = (pageNumber - 1) * limitNumber;

    // Fetch courses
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
    return res.status(500).json({
      success: false,
      message: "Failed to fetch courses",
    });
  }
};

export const getInstructorCourses = async (req, res) => {
  try {
    const filter = req.user.role === "admin"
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
    return res.status(500).json({
      success: false,
      message: "Failed to fetch instructor courses",
    });
  }
};



// 3. GET SINGLE COURSE
export const getSingleCourse = async (req, res) => {
  try {
    const { id } = req.params;

    // Find course by ID
    const course = await Course.findById(id)
      .populate("instructor", "name email");

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Only published courses are publicly accessible.
    // Instructors can also view their own unpublished courses.
    const isOwner =
      req.user &&
      course.instructor._id.toString() === req.user._id.toString();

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
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch course",
    });
  }
};



import mongoose from "mongoose";

// 4. UPDATE COURSE
export const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      title,
      description,
      thumbnail,
      category,
      price,
      level,
      isPublished,
    } = req.body;

    // Validate course ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    // Find course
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

    // Update allowed fields
    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (thumbnail !== undefined) course.thumbnail = thumbnail;
    if (category !== undefined) course.category = category;
    if (price !== undefined) course.price = price;
    if (level !== undefined) course.level = level;
    if (isPublished !== undefined) course.isPublished = isPublished;

    await course.save();

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      course,
    });

  } catch (error) {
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




// 5. DELETE COURSE
export const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate course ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    // Find course
    const course = await Course.findById(id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Check ownership
    if (
      course.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this course",
      });
    }

    // Delete course
    await Course.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Course deleted successfully",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Course deletion failed",
    });
  }
};


