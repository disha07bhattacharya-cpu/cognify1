
import mongoose from "mongoose";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/quizAttemptSchema.js";

// 1. Create Quiz
export const createQuiz = async (req, res) => {
  try {
    const { title, description, course, questions } = req.body;

    if (!title || !course || !Array.isArray(questions) || !questions.length) {
      return res.status(400).json({
        success: false,
        message: "Title, course and questions are required.",
      });
    }

    const totalMarks = questions.reduce(
      (total, question) => total + Number(question.marks || 1),
      0
    );

    const quiz = await Quiz.create({
      title,
      description,
      course,
      questions,
      totalMarks,
      createdBy: req.user._id || req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Quiz created successfully.",
      quiz,
    });
  } catch (error) {
    console.error("CREATE QUIZ ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. Get All Quizzes
export const getQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find()
      .populate("course", "title")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: quizzes.length,
      quizzes,
    });
  } catch (error) {
    console.error("GET QUIZZES ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Get Single Quiz
export const getQuizById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const quiz = await Quiz.findById(id)
      .populate("course", "title")
      .populate("createdBy", "name email");

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found.",
      });
    }

    return res.status(200).json({
      success: true,
      quiz,
    });
  } catch (error) {
    console.error("GET QUIZ ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. Update Quiz
export const updateQuiz = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const quiz = await Quiz.findOne({
      _id: id,
      createdBy: req.user._id || req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found or unauthorized.",
      });
    }

    Object.assign(quiz, req.body);

    if (Array.isArray(req.body.questions)) {
      quiz.totalMarks = req.body.questions.reduce(
        (total, question) => total + Number(question.marks || 1),
        0
      );
    }

    await quiz.save();

    return res.status(200).json({
      success: true,
      message: "Quiz updated successfully.",
      quiz,
    });
  } catch (error) {
    console.error("UPDATE QUIZ ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. Delete Quiz
export const deleteQuiz = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const quiz = await Quiz.findOneAndDelete({
      _id: id,
      createdBy: req.user._id || req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found or unauthorized.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE QUIZ ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 6. Submit Quiz
export const submitQuiz = async (req, res) => {
  try {
    if (req.user?.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can submit quizzes.",
      });
    }

    const { id } = req.params;
    const { answers } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    if (
      !answers ||
      typeof answers !== "object"
    ) {
      return res.status(400).json({
        success: false,
        message: "Please submit your answers.",
      });
    }

    const quiz = await Quiz.findById(id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found.",
      });
    }

    let score = 0;
    let correctAnswers = 0;
    let totalMarks = 0;

    const evaluatedAnswers = quiz.questions.map((question, index) => {
      let submittedAnswer = "";

      // Array answer format
      if (Array.isArray(answers)) {
        const submitted = answers.find((item) => {
          return (
            String(item.questionId || "") === String(question._id) ||
            Number(item.questionIndex) === index
          );
        });

        submittedAnswer =
          submitted?.selectedAnswer ??
          submitted?.answer ??
          "";
      } else {
        // Object answer format
        submittedAnswer =
          answers[String(question._id)] ??
          answers[String(index)] ??
          "";
      }

      submittedAnswer = String(submittedAnswer).trim();

      const correctAnswer = String(
        question.correctAnswer || ""
      ).trim();

      const isCorrect =
        submittedAnswer !== "" &&
        submittedAnswer.toLowerCase() ===
          correctAnswer.toLowerCase();

      const marks = Number(question.marks || 1);

      totalMarks += marks;

      if (isCorrect) {
        score += marks;
        correctAnswers++;
      }

      return {
        questionIndex: index,
        selectedAnswer: submittedAnswer,
        isCorrect,
      };
    });

    // Save attempt
    const attempt = await QuizAttempt.create({
      student: req.user._id || req.user.id,
      quiz: quiz._id,
      course: quiz.course,
      answers: evaluatedAnswers,
      score,
      totalMarks,
      totalQuestions: quiz.questions.length,
      correctAnswers,
      submittedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Quiz submitted successfully.",
      result: {
        attemptId: attempt._id,
        quizId: quiz._id,
        score,
        totalMarks,
        totalQuestions: quiz.questions.length,
        correctAnswers,
        percentage: totalMarks
          ? Number(((score / totalMarks) * 100).toFixed(2))
          : 0,
      },
    });
  } catch (error) {
    console.error("SUBMIT QUIZ ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
