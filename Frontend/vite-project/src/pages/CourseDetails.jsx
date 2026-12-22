
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Loader2,
  AlertCircle,
  PlayCircle,
  Clock,
} from "lucide-react";
import { api } from "../services/api";

export default function CourseDetails() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchCourse() {
      try {
        setLoading(true);
        setError("");

        const result = await api(`/api/courses/${courseId}`);

        if (!active) return;

        const courseData = result.course || result;

        if (!courseData?._id) {
          throw new Error("Invalid course response from server.");
        }

        setCourse(courseData);
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load course details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchCourse();

    return () => {
      active = false;
    };
  }, [courseId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="text-center">
          <Loader2
            size={35}
            className="mx-auto animate-spin text-purple-700"
          />
          <p className="mt-3 text-sm text-gray-500">
            Loading course details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7fb] p-5">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <AlertCircle size={40} className="mx-auto text-red-500" />

          <h2 className="mt-4 text-xl font-bold text-gray-900">
            Course not found
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {error || "This course is unavailable."}
          </p>

          <Link
            to="/courses"
            className="mt-6 inline-flex rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white hover:bg-purple-800"
          >
            Back to Courses
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/courses"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-purple-700 hover:text-purple-900"
        >
          <ArrowLeft size={18} />
          Back to Courses
        </Link>

        <div className="grid overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm lg:grid-cols-2">
          <div className="min-h-64 bg-purple-50">
            {course.thumbnail ? (
              <img
                src={course.thumbnail}
                alt={course.title}
                className="h-full min-h-64 w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-64 items-center justify-center text-purple-400">
                <BookOpen size={85} />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center p-7 sm:p-10">
            <span className="w-fit rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700">
              {course.category || "General"}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold text-gray-900">
              {course.title}
            </h1>

            <p className="mt-4 leading-7 text-gray-500">
              {course.description || "No course description available."}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              <div>
                <p className="text-xs text-gray-400">Course Price</p>
                <p className="mt-1 text-2xl font-extrabold text-purple-700">
                  {Number(course.price) === 0
                    ? "FREE"
                    : `₹${course.price}`}
                </p>
              </div>

              {course.duration && (
                <div>
                  <p className="text-xs text-gray-400">Duration</p>
                  <p className="mt-1 flex items-center gap-2 font-semibold text-gray-800">
                    <Clock size={17} />
                    {course.duration}
                  </p>
                </div>
              )}
            </div>

            <Link
              to="/videos"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 px-6 py-3.5 font-bold text-white transition hover:bg-purple-800"
            >
              <PlayCircle size={19} />
              Explore Video Lessons
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
