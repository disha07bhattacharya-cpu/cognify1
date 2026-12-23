
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle,
  Loader2,
  Lock,
} from "lucide-react";

import { courseAPI, enrollmentAPI } from "../services/api";

export default function CourseDetails() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadCourse() {
      try {
        setLoading(true);
        setError("");

        const [courseResult, enrollmentResult] = await Promise.all([
          courseAPI.getById(courseId),
          enrollmentAPI.check(courseId),
        ]);

        setCourse(courseResult.course || courseResult);
        setIsEnrolled(enrollmentResult.isEnrolled);
      } catch (err) {
        setError(err.message || "Unable to load course.");
      } finally {
        setLoading(false);
      }
    }

    loadCourse();
  }, [courseId]);

  const handleEnroll = async () => {
    try {
      setEnrolling(true);
      setError("");
      setMessage("");

      const result = await enrollmentAPI.enroll(courseId);

      setIsEnrolled(true);
      setMessage(result.message || "Successfully enrolled!");
    } catch (err) {
      setError(err.message || "Enrollment failed.");
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" size={35} />
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-red-600">{error}</p>
        <Link to="/courses" className="text-blue-600">
          Back to Courses
        </Link>
      </div>
    );
  }

  if (!course) return null;

  const price = Number(course.price || 0);
  const image = course.thumbnail || course.image;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-5xl mx-auto">

        <Link
          to="/courses"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6"
        >
          <ArrowLeft size={18} />
          Back to Courses
        </Link>

        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">

          {image && (
            <img
              src={image}
              alt={course.title}
              className="w-full h-64 md:h-80 object-cover"
            />
          )}

          <div className="p-6 md:p-8">

            <div className="flex gap-3 flex-wrap mb-4">
              {course.category && (
                <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                  {course.category}
                </span>
              )}

              <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">
                {price === 0 ? "Free Course" : `₹${price}`}
              </span>
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {course.title}
            </h1>

            <p className="text-gray-600 leading-7 whitespace-pre-line">
              {course.description || "No description available."}
            </p>

            {error && (
              <p className="mt-5 text-red-600">{error}</p>
            )}

            {message && (
              <p className="mt-5 text-green-600">{message}</p>
            )}

            <div className="mt-8">

              {isEnrolled ? (
                <div className="space-y-4">
                  <p className="flex items-center gap-2 text-green-600 font-semibold">
                    <CheckCircle size={20} />
                    You are enrolled in this course.
                  </p>

                  <Link
                    to="/my-courses"
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
                  >
                    <BookOpen size={18} />
                    Go to My Courses
                  </Link>
                </div>
              ) : price > 0 ? (
                <div>
                  <button
                    disabled
                    className="flex items-center gap-2 bg-gray-300 text-gray-600 px-6 py-3 rounded-lg cursor-not-allowed"
                  >
                    <Lock size={18} />
                    Payment Required
                  </button>

                  <p className="text-sm text-gray-500 mt-2">
                    Payment gateway integration is not available yet.
                  </p>
                </div>
              ) : (
                <button
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-6 py-3 rounded-lg"
                >
                  {enrolling ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Enrolling...
                    </>
                  ) : (
                    <>
                      <BookOpen size={18} />
                      Enroll for Free
                    </>
                  )}
                </button>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
