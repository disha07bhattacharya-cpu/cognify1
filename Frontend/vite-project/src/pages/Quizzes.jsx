
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  ClipboardList,
  Search,
  BookOpen,
  Pencil,
  Trash2,
  X,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle,
  Play,
  Trophy,
  ChevronRight,
} from "lucide-react";

import { quizAPI, courseAPI } from "../services/api";

const emptyQuestion = () => ({
  questionText: "",
  options: ["", "", "", ""],
  correctAnswer: "",
  marks: 1,
});

const emptyForm = () => ({
  title: "",
  description: "",
  course: "",
  questions: [emptyQuestion()],
});

export default function Quizzes({ user }) {
  const [quizzes, setQuizzes] = useState([]);
  const [courses, setCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openingQuiz, setOpeningQuiz] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  const currentUserId = user?._id || user?.id;

  const canCreate =
    user?.role === "instructor" || user?.role === "admin";

  // LOAD QUIZZES AND COURSES
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [quizResult, courseResult] = await Promise.all([
        quizAPI.getAll(),
        courseAPI.getAll(),
      ]);

      setQuizzes(quizResult.quizzes || []);
      setCourses(courseResult.courses || []);
    } catch (err) {
      setError(err.message || "Unable to load quizzes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // CHECK QUIZ CREATOR
  const isCreator = (quiz) => {
    const creatorId =
      typeof quiz.createdBy === "object"
        ? quiz.createdBy?._id
        : quiz.createdBy;

    return (
      currentUserId &&
      String(creatorId) === String(currentUserId)
    );
  };

  // CREATE QUIZ
  const openCreate = () => {
    if (!canCreate) return;

    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setShowForm(true);
  };

  // EDIT QUIZ
  const openEdit = (quiz) => {
    if (!canCreate || !isCreator(quiz)) return;

    setEditingId(quiz._id);

    setForm({
      title: quiz.title || "",
      description: quiz.description || "",
      course:
        typeof quiz.course === "object"
          ? quiz.course?._id || ""
          : quiz.course || "",
      questions: (quiz.questions || []).map((question) => ({
        questionText: question.questionText || "",
        options: [...(question.options || []), "", "", "", ""].slice(0, 4),
        correctAnswer: question.correctAnswer || "",
        marks: question.marks || 1,
      })),
    });

    setError("");
    setShowForm(true);
  };

  // UPDATE QUESTION
  const updateQuestion = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, i) =>
        i === index ? { ...question, [field]: value } : question
      ),
    }));
  };

  // UPDATE OPTION
  const updateOption = (questionIndex, optionIndex, value) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, i) => {
        if (i !== questionIndex) return question;

        const options = [...question.options];
        const oldValue = options[optionIndex];

        options[optionIndex] = value;

        return {
          ...question,
          options,
          correctAnswer:
            question.correctAnswer === oldValue && oldValue
              ? value
              : question.correctAnswer,
        };
      }),
    }));
  };

  // ADD QUESTION
  const addQuestion = () => {
    setForm((previous) => ({
      ...previous,
      questions: [...previous.questions, emptyQuestion()],
    }));
  };

  // REMOVE QUESTION
  const removeQuestion = (index) => {
    setForm((previous) => ({
      ...previous,
      questions:
        previous.questions.length === 1
          ? previous.questions
          : previous.questions.filter((_, i) => i !== index),
    }));
  };

  // SAVE QUIZ
  const handleSave = async (event) => {
    event.preventDefault();

    if (!canCreate) return;

    if (!form.title.trim() || !form.course || !form.questions.length) {
      setError("Enter a quiz title, select a course and add questions.");
      return;
    }

    for (let i = 0; i < form.questions.length; i++) {
      const question = form.questions[i];
      const options = question.options.map((option) => option.trim());

      if (
        !question.questionText.trim() ||
        options.some((option) => !option) ||
        new Set(options).size !== options.length ||
        !question.correctAnswer.trim() ||
        !options.includes(question.correctAnswer.trim())
      ) {
        setError(
          `Complete question ${i + 1}. All four options must be filled, unique, and have a correct answer.`
        );
        return;
      }

      if (
        !Number.isFinite(Number(question.marks)) ||
        Number(question.marks) < 1
      ) {
        setError(`Question ${i + 1} must have at least 1 mark.`);
        return;
      }
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        course: form.course,
        questions: form.questions.map((question) => ({
          questionText: question.questionText.trim(),
          options: question.options.map((option) => option.trim()),
          correctAnswer: question.correctAnswer.trim(),
          marks: Number(question.marks),
        })),
      };

      if (editingId) {
        await quizAPI.update(editingId, payload);
      } else {
        await quizAPI.create(payload);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm());

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save quiz.");
    } finally {
      setSaving(false);
    }
  };

  // DELETE QUIZ
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this quiz?")) {
      return;
    }

    try {
      setError("");
      await quizAPI.delete(id);

      setQuizzes((previous) =>
        previous.filter((quiz) => quiz._id !== id)
      );
    } catch (err) {
      setError(err.message || "Unable to delete quiz.");
    }
  };

  // START QUIZ
  const startQuiz = async (quiz) => {
    try {
      setOpeningQuiz(true);
      setError("");

      const response = await quizAPI.getById(quiz._id);

      setActiveQuiz(response.quiz);
      setAnswers({});
      setResult(null);
    } catch (err) {
      setError(err.message || "Unable to open quiz.");
    } finally {
      setOpeningQuiz(false);
    }
  };

  // SUBMIT QUIZ AND SAVE ATTEMPT IN DATABASE
  const submitQuiz = async () => {
    if (!activeQuiz || submitting) return;

    const unanswered = activeQuiz.questions.some(
      (_, index) =>
        answers[index] === undefined || answers[index] === ""
    );

    if (unanswered) {
      setError("Please answer every question.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const response = await quizAPI.submit(
        activeQuiz._id,
        answers
      );

      if (!response.success || !response.result) {
        throw new Error("Invalid quiz submission response.");
      }

      const resultData = response.result;

      setResult({
        score: resultData.score,
        total: resultData.totalMarks,
        percentage: resultData.percentage,
      });

    } catch (err) {
      console.error("SUBMIT QUIZ ERROR:", err);
      setError(err.message || "Unable to submit quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  // CLOSE QUIZ
  const closeQuiz = () => {
    setActiveQuiz(null);
    setAnswers({});
    setResult(null);
    setError("");
    setSubmitting(false);
  };

  // SEARCH QUIZZES
  const filteredQuizzes = quizzes.filter((quiz) => {
    const query = search.toLowerCase();

    return (
      quiz.title?.toLowerCase().includes(query) ||
      quiz.description?.toLowerCase().includes(query) ||
      quiz.course?.title?.toLowerCase().includes(query)
    );
  });

  const totalMarks = (questions = []) =>
    questions.reduce(
      (total, question) =>
        total + Number(question.marks || 1),
      0
    );

  const answeredCount = Object.values(answers).filter(
    (answer) => answer !== undefined && answer !== ""
  ).length;

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
            >
              <ArrowLeft size={20} />
            </Link>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 sm:text-2xl">
                Quizzes
              </h1>
              <p className="text-sm text-gray-500">
                Test your knowledge and track your learning.
              </p>
            </div>
          </div>

          {canCreate && (
            <button
              onClick={openCreate}
              className="flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-3 text-sm font-bold text-white hover:bg-purple-800"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Create Quiz</span>
              <span className="sm:hidden">Create</span>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <section className="mb-8 rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 p-6 text-white sm:p-8">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-white/15 p-4">
              <ClipboardList size={35} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">
                Learning Assessment
              </h2>
              <p className="mt-2 text-sm text-purple-100">
                Practice what you learn and check your understanding.
              </p>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <div className="rounded-xl bg-white/15 px-4 py-3">
              <p className="text-2xl font-extrabold">
                {quizzes.length}
              </p>
              <p className="text-xs text-purple-100">
                Available Quizzes
              </p>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            <span>{error}</span>
            <button
              className="ml-auto"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Available Quizzes
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Choose a quiz to start practising.
            </p>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={19}
            />
            <input
              type="text"
              placeholder="Search quizzes..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 size={35} className="animate-spin text-purple-700" />
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <ClipboardList size={35} className="mx-auto mb-4 text-purple-700" />

            <h3 className="text-xl font-bold text-gray-900">
              {search ? "No matching quizzes" : "No quizzes available"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {search
                ? "Try another search."
                : canCreate
                  ? "Create a quiz to get started."
                  : "Your instructor has not added any quizzes yet."}
            </p>

            {!search && canCreate && (
              <button
                onClick={openCreate}
                className="mt-6 rounded-xl bg-purple-700 px-6 py-3 text-sm font-bold text-white hover:bg-purple-800"
              >
                Create Your First Quiz
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredQuizzes.map((quiz) => (
              <article
                key={quiz._id}
                className="flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="rounded-xl bg-purple-50 p-3 text-purple-700">
                    <ClipboardList size={24} />
                  </div>

                  {canCreate && isCreator(quiz) && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEdit(quiz)}
                        title="Edit quiz"
                        className="rounded-lg p-2 text-gray-400 hover:bg-purple-50 hover:text-purple-700"
                      >
                        <Pencil size={18} />
                      </button>

                      <button
                        onClick={() => handleDelete(quiz._id)}
                        title="Delete quiz"
                        className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="text-lg font-bold text-gray-900">
                  {quiz.title}
                </h3>

                <p className="mt-2 line-clamp-2 min-h-10 text-sm text-gray-500">
                  {quiz.description ||
                    "Test your understanding of this course."}
                </p>

                <div className="mt-4 space-y-2 text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <BookOpen size={15} className="text-purple-700" />
                    {quiz.course?.title || "Course"}
                  </div>

                  <div className="flex items-center gap-2">
                    <ClipboardList size={15} className="text-purple-700" />
                    {quiz.questions?.length || 0} questions
                  </div>

                  <div className="flex items-center gap-2">
                    <Trophy size={15} className="text-purple-700" />
                    {quiz.totalMarks || totalMarks(quiz.questions)} total marks
                  </div>
                </div>

                <div className="mt-5 border-t border-gray-100 pt-4">
                  <button
                    onClick={() => startQuiz(quiz)}
                    disabled={openingQuiz}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 py-3 text-sm font-bold text-white hover:bg-purple-800 disabled:opacity-50"
                  >
                    {openingQuiz ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Play size={17} />
                    )}
                    Start Quiz
                    <ChevronRight size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {showForm && canCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">
                  {editingId ? "Edit Quiz" : "Create New Quiz"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add questions and select the correct answers.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-xl p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6 p-5 sm:p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Quiz Title *
                </label>
                <input
                  value={form.title}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Example: JavaScript Fundamentals"
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      description: event.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="What will students learn from this quiz?"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Course *
                </label>

                <select
                  value={form.course}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      course: event.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                >
                  <option value="">Select a course</option>

                  {courses.map((course) => (
                    <option key={course._id} value={course._id}>
                      {course.title}
                    </option>
                  ))}
                </select>

                {courses.length === 0 && (
                  <p className="mt-2 text-xs text-red-500">
                    No courses found. Create a course first.
                  </p>
                )}
              </div>

              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-900">
                    Questions ({form.questions.length})
                  </h3>

                  <button
                    type="button"
                    onClick={addQuestion}
                    className="flex items-center gap-2 rounded-lg bg-purple-50 px-3 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-100"
                  >
                    <Plus size={16} />
                    Add Question
                  </button>
                </div>

                {form.questions.map((question, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-gray-200 p-4 sm:p-5"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="font-bold text-gray-800">
                        Question {index + 1}
                      </h4>

                      <button
                        type="button"
                        disabled={form.questions.length === 1}
                        onClick={() => removeQuestion(index)}
                        className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                        title="Remove question"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Question *
                    </label>

                    <textarea
                      value={question.questionText}
                      onChange={(event) =>
                        updateQuestion(index, "questionText", event.target.value)
                      }
                      required
                      rows={2}
                      placeholder="Enter your question"
                      className="mb-4 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-500"
                    />

                    <p className="mb-3 text-sm font-semibold text-gray-700">
                      Options * — select the correct answer below.
                    </p>

                    <div className="space-y-3">
                      {question.options.map((option, optionIndex) => (
                        <div
                          key={optionIndex}
                          className="flex items-center gap-3"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-600">
                            {String.fromCharCode(65 + optionIndex)}
                          </span>

                          <input
                            value={option}
                            onChange={(event) =>
                              updateOption(index, optionIndex, event.target.value)
                            }
                            required
                            placeholder={`Option ${optionIndex + 1}`}
                            className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-purple-500"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="mt-4">
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Correct Answer *
                      </label>

                      <select
                        value={question.correctAnswer}
                        onChange={(event) =>
                          updateQuestion(index, "correctAnswer", event.target.value)
                        }
                        required
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-purple-500"
                      >
                        <option value="">Select the correct option</option>

                        {question.options.map((option, optionIndex) => (
                          <option
                            key={optionIndex}
                            value={option}
                            disabled={!option.trim()}
                          >
                            {String.fromCharCode(65 + optionIndex)} — {option || "Empty option"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-4 max-w-xs">
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Marks
                      </label>

                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={question.marks}
                        onChange={(event) =>
                          updateQuestion(index, "marks", event.target.value)
                        }
                        required
                        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
                <p className="text-sm font-semibold text-gray-600">
                  Total marks: {totalMarks(form.questions)}
                </p>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || courses.length === 0}
                    className="flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white hover:bg-purple-800 disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}

                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Quiz"
                        : "Save Quiz"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeQuiz && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#f6f7fb]">
          <div className="mx-auto max-w-3xl px-5 py-6 sm:px-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <button
                onClick={closeQuiz}
                disabled={submitting}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                <ArrowLeft size={17} />
                Exit Quiz
              </button>

              <span className="text-sm font-semibold text-gray-500">
                {activeQuiz.questions.length} Questions
              </span>
            </div>

            <div className="mb-6 rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 p-6 text-white">
              <p className="text-xs font-bold tracking-widest text-purple-200">
                QUIZ IN PROGRESS
              </p>

              <h1 className="mt-2 text-2xl font-extrabold">
                {activeQuiz.title}
              </h1>

              <p className="mt-2 text-sm text-purple-100">
                {activeQuiz.description}
              </p>

              <div className="mt-4 flex items-center gap-2 text-sm text-purple-100">
                <Trophy size={16} />
                Total marks: {activeQuiz.totalMarks || totalMarks(activeQuiz.questions)}
              </div>
            </div>

            {result ? (
              <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-purple-50 text-purple-700">
                  <Trophy size={32} />
                </div>

                <h2 className="mt-5 text-2xl font-extrabold text-gray-900">
                  Quiz Completed!
                </h2>

                <p className="mt-2 text-gray-500">
                  Your score is
                </p>

                <p className="mt-4 text-5xl font-extrabold text-purple-700">
                  {result.score}
                  <span className="text-2xl text-gray-400">
                    {" "}/ {result.total}
                  </span>
                </p>

                <p className="mt-3 text-lg font-bold text-gray-700">
                  {result.percentage}% score
                </p>

                <button
                  onClick={closeQuiz}
                  className="mt-7 rounded-xl bg-purple-700 px-7 py-3 font-bold text-white hover:bg-purple-800"
                >
                  Back to Quizzes
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-5">
                  {activeQuiz.questions.map((question, index) => (
                    <section
                      key={question._id || index}
                      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"
                    >
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <span className="rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700">
                          Question {index + 1}
                        </span>

                        <span className="text-xs font-semibold text-gray-400">
                          {question.marks || 1} marks
                        </span>
                      </div>

                      <h3 className="mb-5 text-base font-bold leading-7 text-gray-900">
                        {question.questionText}
                      </h3>

                      <div className="space-y-3">
                        {question.options.map((option, optionIndex) => {
                          const selected = answers[index] === option;

                          return (
                            <button
                              key={optionIndex}
                              disabled={submitting}
                              onClick={() => {
                                setAnswers((previous) => ({
                                  ...previous,
                                  [index]: option,
                                }));
                                setError("");
                              }}
                              className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition ${
                                selected
                                  ? "border-purple-500 bg-purple-50 text-purple-800"
                                  : "border-gray-200 text-gray-700 hover:border-purple-300 hover:bg-purple-50/50"
                              } disabled:cursor-not-allowed disabled:opacity-60`}
                            >
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                  selected
                                    ? "bg-purple-700 text-white"
                                    : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {String.fromCharCode(65 + optionIndex)}
                              </span>

                              <span className="flex-1">{option}</span>

                              {selected && <CheckCircle size={18} />}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>

                <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-5">
                  <p className="mb-4 text-sm text-gray-500">
                    Answered {answeredCount} of {activeQuiz.questions.length} questions.
                  </p>

                  <button
                    onClick={submitQuiz}
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 py-3.5 font-bold text-white hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit Quiz
                        <ChevronRight size={18} />
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
