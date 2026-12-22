
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../services/api";
import {
  BookOpen,
  ArrowLeft,
  Upload,
  IndianRupee,
  CheckCircle2,
  Loader2
} from "lucide-react";

export default function CreateCourse() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Web Development",
    price: "0",
    level: "beginner",
    thumbnail: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (Number(form.price) < 0 || !Number.isFinite(Number(form.price))) {
      setError("Enter a valid course price.");
      return;
    }

    setLoading(true);

    try {
      const result = await api("/api/courses/create", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
        }),
      });

      const course = result.course;

      if (course && !course.isPublished) {
        await api(`/api/courses/${course._id}`, {
          method: "PUT",
          body: JSON.stringify({ isPublished: true }),
        });
      }

      navigate("/my-courses");
    } catch (err) {
      setError(err.message || "Course creation failed.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-purple-500 focus:ring-4 focus:ring-purple-100";

  const labelClass =
    "text-sm font-semibold text-gray-700";

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-10 sm:px-8">

      <div className="mx-auto max-w-3xl">

        {/* Back Button */}
        <Link
          to="/dashboard"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-purple-700"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Heading */}
        <div className="mb-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
            <BookOpen size={29} />
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Create New Course
          </h1>

          <p className="mt-3 text-sm text-gray-500 sm:text-base">
            Share your knowledge with Cognify students.
          </p>
        </div>

        {/* Form Card */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          <div className="border-b border-gray-100 px-6 py-5 sm:px-8">
            <h2 className="font-bold text-gray-900">
              Course Information
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Fill in the details to create your course.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8">

            {/* Course Title */}
            <div>
              <label className={labelClass}>
                Course Title <span className="text-red-500">*</span>
              </label>

              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Complete Web Development Fundamentals"
                className={inputClass}
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className={labelClass}>
                Description <span className="text-red-500">*</span>
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="What will students learn in this course?"
                rows={5}
                className={`${inputClass} resize-y`}
                required
              />

              <p className="mt-2 text-xs text-gray-400">
                Explain the course content and learning outcomes.
              </p>
            </div>

            {/* Category */}
            <div>
              <label className={labelClass}>
                Category <span className="text-red-500">*</span>
              </label>

              <input
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="Web Development"
                className={inputClass}
                required
              />
            </div>

            {/* Level */}
            <div>
              <label className={labelClass}>
                Course Level
              </label>

              <select
                name="level"
                value={form.level}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            {/* Thumbnail */}
            <div>
              <label className={labelClass}>
                Thumbnail Image URL
              </label>

              <div className="relative">
                <Upload
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  name="thumbnail"
                  value={form.thumbnail}
                  onChange={handleChange}
                  placeholder="https://example.com/image.jpg"
                  className={`${inputClass} pl-11`}
                />
              </div>

              {form.thumbnail && (
                <div className="mt-4 overflow-hidden rounded-xl border border-gray-200">
                  <img
                    src={form.thumbnail}
                    alt="Course thumbnail preview"
                    className="h-48 w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>

            {/* Price */}
            <div>
              <label className={labelClass}>
                Course Price (₹)
              </label>

              <div className="relative">
                <IndianRupee
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="number"
                  name="price"
                  min="0"
                  value={form.price}
                  onChange={handleChange}
                  className={`${inputClass} pl-11`}
                  required
                />
              </div>

              <div className="mt-3 flex items-start gap-3 rounded-xl bg-purple-50 p-4">
                <CheckCircle2
                  size={20}
                  className="mt-0.5 shrink-0 text-purple-700"
                />

                <div>
                  <p className="text-sm font-bold text-purple-800">
                    {Number(form.price) === 0
                      ? "Free Course"
                      : "Paid Course"}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-purple-700">
                    {Number(form.price) === 0
                      ? "This course will be free for students."
                      : `Students will see this course priced at ₹${form.price}.`}
                  </p>
                </div>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-6 py-4 text-sm font-bold text-white shadow-md shadow-purple-200 transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Creating Course...
                </>
              ) : (
                <>
                  <BookOpen size={19} />
                  Create & Publish Course
                </>
              )}
            </button>

          </form>
        </div>

        <p className="mt-5 text-center text-xs text-gray-400">
          Make sure your course information is correct before publishing.
        </p>

      </div>
    </main>
  );
}
