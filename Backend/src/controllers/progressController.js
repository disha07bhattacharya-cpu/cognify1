import Progress from "../models/Progress.js";
import Video from "../models/videoSchema.js";

// Mark a video as completed
export const markVideoCompleted = async (req, res) => {
  try {
    const { courseId, videoId } = req.body;

    if (!courseId || !videoId) {
      return res.status(400).json({
        success: false,
        message: "Course ID and Video ID are required",
      });
    }

    const video = await Video.findOne({
      _id: videoId,
      course: courseId,
    });

    if (!video) {
      return res.status(404).json({
        success: false,
        message: "Video not found in this course",
      });
    }

    const totalVideos = await Video.countDocuments({
      course: courseId,
    });

    let progress = await Progress.findOne({
      student: req.user.id,
      course: courseId,
    });

    if (!progress) {
      progress = new Progress({
        student: req.user.id,
        course: courseId,
        totalVideos,
        completedVideos: [],
      });
    }

    if (!progress.completedVideos.some(
      (id) => id.toString() === videoId
    )) {
      progress.completedVideos.push(videoId);
    }

    progress.totalVideos = totalVideos;
    progress.completedCount = progress.completedVideos.length;

    progress.percentage = totalVideos > 0
      ? Math.round((progress.completedCount / totalVideos) * 100)
      : 0;

    progress.isCompleted =
      totalVideos > 0 && progress.completedCount >= totalVideos;

    await progress.save();

    res.status(200).json({
      success: true,
      message: "Video marked as completed",
      progress,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get student course progress
export const getCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params;

    const progress = await Progress.findOne({
      student: req.user.id,
      course: courseId,
    }).populate("course", "title");

    if (!progress) {
      return res.status(200).json({
        success: true,
        message: "No progress found for this course yet",
        progress: null,
      });
    }

    res.status(200).json({
      success: true,
      progress,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};