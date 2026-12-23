
import Course from "../models/courseSchema.js";
import Enrollment from "../models/enrollmentSchema.js";
import Video from "../models/videoSchema.js";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/quizAttemptSchema.js";

// ==================================
// INSTRUCTOR DASHBOARD
// ==================================
export const getInstructorDashboard = async (req, res) => {
  try {
    const instructorId = req.user._id || req.user.id;

    // Find all courses created by instructor
    const courses = await Course.find({
      instructor: instructorId,
    }).select("_id");

    const courseIds = courses.map((course) => course._id);

    // Get dashboard statistics
    const [
      totalCourses,
      totalStudents,
      totalQuizzes,
      totalVideos,
    ] = await Promise.all([
      Course.countDocuments({
        instructor: instructorId,
      }),

      Enrollment.distinct("student", {
        course: { $in: courseIds },
      }).then((students) => students.length),

      Quiz.countDocuments({
        createdBy: instructorId,
      }),

      Video.countDocuments({
        course: { $in: courseIds },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Instructor dashboard fetched successfully",
      dashboard: {
        totalCourses,
        totalStudents,
        totalQuizzes,
        totalVideos,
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

// ==================================
// STUDENT DASHBOARD
// ==================================
export const getStudentDashboard = async (req, res) => {
  try {
    const studentId = req.user._id || req.user.id;

    // Find all courses enrolled by student
    const enrollments = await Enrollment.find({
      student: studentId,
    }).select("course");

    const courseIds = enrollments.map(
      (enrollment) => enrollment.course
    );

    // Get dashboard statistics
    const [
      totalEnrollments,
      totalAvailableQuizzes,
      quizzesAttempted,
      totalVideos,
    ] = await Promise.all([
      Enrollment.countDocuments({
        student: studentId,
      }),

      Quiz.countDocuments({
        course: { $in: courseIds },
      }),

      QuizAttempt.countDocuments({
        student: studentId,
      }),

      Video.countDocuments({
        course: { $in: courseIds },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Student dashboard fetched successfully",
      dashboard: {
        totalEnrollments,
        totalAvailableQuizzes,
        quizzesAttempted,
        totalVideos,
      },
    });
  } catch (error) {
    console.error("STUDENT DASHBOARD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
