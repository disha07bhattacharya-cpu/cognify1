import Course from "../models/courseSchema.js";
import Enrollment from "../models/enrollmentSchema.js";
import Video from "../models/videoSchema.js";
import Quiz from "../models/Quiz.js";

export const getInstructorDashboard = async (req, res) => {
  try {
    const instructorId = req.user._id;

    // Get instructor courses
    const courses = await Course.find({
      instructor: instructorId,
    }).select("_id");

    const courseIds = courses.map((course) => course._id);

    // Count dashboard data
    const totalCourses = courseIds.length;

    const totalEnrollments = await Enrollment.countDocuments({
      course: { $in: courseIds },
    });

    const totalVideos = await Video.countDocuments({
      course: { $in: courseIds },
    });

    const totalQuizzes = await Quiz.countDocuments({
      course: { $in: courseIds },
    });

    return res.status(200).json({
      success: true,
      dashboard: {
        totalCourses,
        totalEnrollments,
        totalVideos,
        totalQuizzes,
      },
    });

  } catch (error) {
    console.error("INSTRUCTOR DASHBOARD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};