
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import {
  Plus,
  BookOpen,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  GraduationCap,
  IndianRupee,
  RefreshCw,
} from "lucide-react";

export default function MyCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  async function loadCourses() {
    setError("");

    try {
      const result = await api("/api/courses/mine");
      setCourses(result.courses || []);
    } catch (err) {
      setError(err.message || "Failed to load your courses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  async function togglePublish(course) {
    setError("");
    setActionLoading(course._id);

    try {
      await api(`/api/courses/${course._id}`, {
        method: "PUT",
        body: JSON.stringify({
          isPublished: !course.isPublished,
        }),
      });

      await loadCourses();
    } catch (err) {
      setError(err.message || "Unable to update course status.");
    } finally {
      setActionLoading("");
    }
  }

  async function deleteCourse(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this course? This action cannot be undone."
    );

    if (!confirmed) return;

    setError("");
    setActionLoading(id);

    try {
      await api(`/api/courses/${id}`, {
        method: "DELETE",
      });

      setCourses((current) =>
        current.filter((course) => course._id !== id)
      );
    } catch (err) {
      setError(err.message || "Unable to delete course.");
    } finally {
      setActionLoading("");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={38} className="animate-spin text-purple-700" />
          <p className="text-sm font-medium text-gray-500">
            Loading your courses...
          </p>
        </div>
      </main>
    );
  }

  const publishedCount = courses.filter(
    (course) => course.isPublished
  ).length;

  const draftCount = courses.length - publishedCount;

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-extrabold tracking-[2px] text-purple-700">
              INSTRUCTOR PANEL
            </span>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
              My Courses
            </h1>

            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              Manage your courses and learning content.
            </p>
          </div>

          <Link
            to="/create-course"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-purple-200 transition hover:bg-purple-800"
          >
            <Plus size={19} />
            Create Course
          </Link>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Total Courses
              </p>
              <BookOpen className="text-purple-700" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-extrabold text-gray-900">
              {courses.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Published
              </p>
              <Eye className="text-green-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-extrabold text-gray-900">
              {publishedCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Drafts
              </p>
              <EyeOff className="text-orange-500" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-extrabold text-gray-900">
              {draftCount}
            </h2>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-600">{error}</p>

            <button
              onClick={loadCourses}
              className="inline-flex items-center gap-2 text-sm font-bold text-red-700 hover:text-red-900"
            >
              <RefreshCw size={15} />
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {courses.length === 0 ? (
          <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white px-5 text-center shadow-sm">
            <div className="mb-5 rounded-full bg-purple-50 p-5 text-purple-700">
              <GraduationCap size={45} />
            </div>

            <h2 className="text-xl font-bold text-gray-900">
              No courses yet
            </h2>

            <p className="mt-2 max-w-md text-sm text-gray-500">
              You haven't created any courses. Start sharing your knowledge
              with students by creating your first course.
            </p>

            <Link
              to="/create-course"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-purple-800"
            >
              <Plus size={18} />
              Create Your First Course
            </Link>
          </div>
        ) : (
          <>
            {/* Course List Header */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Your Courses
              </h2>

              <span className="text-sm text-gray-500">
                {courses.length} {courses.length === 1 ? "course" : "courses"}
              </span>
            </div>

            {/* Course Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {courses.map((course) => (
                <article
                  key={course._id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  {/* Thumbnail */}
                  <div className="relative h-48 overflow-hidden bg-purple-50">
                    {course.thumbnail ? (
                      <img
                        src={course.thumbnail}
                        alt={course.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-purple-400">
                        <BookOpen size={55} />
                      </div>
                    )}

                    <span
                      className={`absolute right-4 top-4 rounded-lg px-3 py-1.5 text-xs font-bold shadow-sm ${
                        course.isPublished
                          ? "bg-green-100 text-green-700"
                          : "bg-orange-100 text-orange-700"
                      }`}
                    >
                      {course.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>

                  {/* Course Content */}
                  <div className="flex flex-col p-5">
                    <div className="mb-3">
                      <span className="rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700">
                        {course.category || "General"}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 min-h-14 text-lg font-bold text-gray-900">
                      {course.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 min-h-11 text-sm leading-6 text-gray-500">
                      {course.description}
                    </p>

                    {/* Price */}
                    <div className="mt-5 flex items-center gap-1 border-t border-gray-100 pt-4">
                      <IndianRupee size={17} className="text-purple-700" />

                      <strong className="text-lg font-extrabold text-purple-700">
                        {Number(course.price) === 0
                          ? "Free Course"
                          : course.price}
                      </strong>
                    </div>

                    {/* Actions */}
                    <div className="mt-4 grid grid-cols-[1fr_1fr_auto] gap-2">
                      <Link
                        to={`/courses/${course._id}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2.5 text-xs font-bold text-gray-700 transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700"
                      >
                        <Edit size={15} />
                        View
                      </Link>

                      <button
                        onClick={() => togglePublish(course)}
                        disabled={actionLoading === course._id}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-purple-50 px-3 py-2.5 text-xs font-bold text-purple-700 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionLoading === course._id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : course.isPublished ? (
                          <>
                            <EyeOff size={15} />
                            Unpublish
                          </>
                        ) : (
                          <>
                            <Eye size={15} />
                            Publish
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => deleteCourse(course._id)}
                        disabled={actionLoading === course._id}
                        title="Delete course"
                        aria-label={`Delete ${course.title}`}
                        className="flex items-center justify-center rounded-lg bg-red-50 px-3 py-2.5 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
