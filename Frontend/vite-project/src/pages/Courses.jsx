
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import {
  BookOpen,
  Search,
  ArrowRight,
  Loader2,
  ArrowLeft,
} from "lucide-react";

export default function Courses() {
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchCourses() {
      try {
        setLoading(true);
        setError("");

        const query = new URLSearchParams();

        if (search.trim()) {
          query.set("search", search.trim());
        }

        query.set("limit", "50");

        const result = await api(`/api/courses?${query.toString()}`);

        if (active) {
          setCourses(result.courses || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load courses.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    const timeout = setTimeout(fetchCourses, 300);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [search]);

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">

        {/* Back Button */}
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-7 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <header className="mb-8">
          <span className="text-xs font-extrabold tracking-[2px] text-purple-700">
            LEARN SOMETHING NEW
          </span>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Explore Courses
          </h1>

          <p className="mt-3 text-sm text-gray-500 sm:text-base">
            Discover courses and develop new skills with Cognify.
          </p>
        </header>

        <div className="mb-9 flex h-14 max-w-xl items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 shadow-sm focus-within:border-purple-400 focus-within:ring-4 focus-within:ring-purple-100">
          <Search size={21} className="shrink-0 text-gray-400" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className="w-full border-none bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
          />
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-4">
            <Loader2 size={35} className="animate-spin text-purple-700" />
            <p className="text-sm font-medium text-gray-500">
              Loading courses...
            </p>
          </div>
        ) : courses.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white px-5 text-center shadow-sm">
            <div className="mb-5 rounded-full bg-purple-50 p-5 text-purple-700">
              <BookOpen size={42} />
            </div>

            <h2 className="text-xl font-bold text-gray-900">
              No courses found
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Try another search or check back later.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Available Courses
              </h2>

              <span className="text-sm text-gray-500">
                {courses.length} courses
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {courses.map((course) => (
                <article
                  key={course._id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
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

                    <span className="absolute left-4 top-4 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-purple-700 shadow-sm">
                      {course.category || "General"}
                    </span>
                  </div>

                  <div className="flex flex-col p-5">
                    <h3 className="line-clamp-2 min-h-14 text-lg font-bold text-gray-900 transition group-hover:text-purple-700">
                      {course.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 min-h-11 text-sm leading-6 text-gray-500">
                      {course.description}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
                      <strong className="text-lg font-extrabold text-purple-700">
                        {Number(course.price) === 0
                          ? "FREE"
                          : `₹${course.price}`}
                      </strong>

                      <Link
                        to={`/courses/${course._id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-purple-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-purple-800"
                      >
                        View Details
                        <ArrowRight size={15} />
                      </Link>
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
