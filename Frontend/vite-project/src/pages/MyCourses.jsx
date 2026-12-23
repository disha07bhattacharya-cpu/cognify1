
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Loader2,
  ArrowRight,
  GraduationCap,
  ArrowLeft,
} from "lucide-react";

import { enrollmentAPI } from "../services/api";

export default function MyCourses() {
  const navigate = useNavigate();

  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchMyCourses() {
      try {
        setLoading(true);
        setError("");

        const result = await enrollmentAPI.getMyCourses();

        setEnrollments(result.enrollments || []);
      } catch (err) {
        setError(err.message || "Failed to load your courses.");
      } finally {
        setLoading(false);
      }
    }

    fetchMyCourses();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" size={35} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-6xl mx-auto">

        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-7 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <h1 className="text-3xl font-bold text-gray-900">
          My Courses
        </h1>

        <p className="text-gray-500 mt-2 mb-8">
          Continue learning from your enrolled courses.
        </p>

        {error && (
          <p className="text-red-600 bg-red-50 p-4 rounded-lg mb-5">
            {error}
          </p>
        )}

        {!error && enrollments.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center">
            <GraduationCap
              size={48}
              className="mx-auto text-gray-400 mb-4"
            />

            <h2 className="text-xl font-semibold mb-2">
              No enrolled courses yet
            </h2>

            <p className="text-gray-500 mb-5">
              Explore courses and start learning.
            </p>

            <Link
              to="/courses"
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 transition"
            >
              Explore Courses
              <ArrowRight size={18} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

            {enrollments.map((enrollment) => {
              const course = enrollment.course;

              if (!course) return null;

              const image = course.thumbnail || course.image;
              const progress = enrollment.progress || 0;

              return (
                <div
                  key={enrollment._id}
                  className="bg-white rounded-xl shadow-sm overflow-hidden"
                >

                  {image ? (
                    <img
                      src={image}
                      alt={course.title}
                      className="w-full h-48 object-cover"
                    />
                  ) : (
                    <div className="w-full h-48 bg-blue-50 flex items-center justify-center">
                      <BookOpen size={45} className="text-blue-400" />
                    </div>
                  )}

                  <div className="p-5">

                    <h2 className="text-lg font-bold text-gray-900 mb-2">
                      {course.title}
                    </h2>

                    <p className="text-gray-500 text-sm mb-4 line-clamp-3">
                      {course.description || "No description available."}
                    </p>

                    <div className="mb-4">

                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-500">Progress</span>
                        <span className="font-semibold">
                          {progress}%
                        </span>
                      </div>

                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(0, progress))}%`,
                          }}
                        />
                      </div>

                    </div>

                    <p className="text-xs text-green-600 mb-4">
                      Status: {enrollment.paymentStatus}
                    </p>

                    <Link
                      to={`/courses/${course._id}`}
                      className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg transition"
                    >
                      View Course
                      <ArrowRight size={18} />
                    </Link>

                  </div>
                </div>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
}
