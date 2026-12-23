
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import AuthLayout from "../components/AuthLayout";
import {
  User,
  Mail,
  Lock,
  UserPlus,
  Loader2,
  ArrowRight,
  GraduationCap,
  Users,
} from "lucide-react";

export default function Register({ onLogin }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });

      onLogin(result.user);
      navigate("/profile");
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-purple-500 focus:ring-4 focus:ring-purple-100";

  const labelClass = "mb-2 block text-sm font-semibold text-gray-700";

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start your learning journey with Cognify."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Full Name */}
        <div>
          <label className={labelClass}>Full name</label>
          <div className="relative">
            <User
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              name="name"
              placeholder="Enter your name"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              className={inputClass}
              required
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className={labelClass}>Email address</label>
          <div className="relative">
            <Mail
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              className={inputClass}
              required
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className={labelClass}>Password</label>
          <div className="relative">
            <Lock
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="password"
              name="password"
              placeholder="Minimum 8 characters"
              minLength={8}
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              className={inputClass}
              required
            />
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Use at least 8 characters for your password.
          </p>
        </div>

        {/* Role Selection */}
        <div>
          <label className={labelClass}>Select your role</label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                setForm({ ...form, role: "student" })
              }
              className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${
                form.role === "student"
                  ? "border-purple-600 bg-purple-50 text-purple-700 ring-2 ring-purple-100"
                  : "border-gray-200 bg-white text-gray-600 hover:border-purple-300"
              }`}
            >
              <GraduationCap size={20} />
              Student
            </button>

            <button
              type="button"
              onClick={() =>
                setForm({ ...form, role: "instructor" })
              }
              className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${
                form.role === "instructor"
                  ? "border-purple-600 bg-purple-50 text-purple-700 ring-2 ring-purple-100"
                  : "border-gray-200 bg-white text-gray-600 hover:border-purple-300"
              }`}
            >
              <Users size={20} />
              Instructor
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-purple-200 transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 size={19} className="animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              <UserPlus size={19} />
              Create Account
              <ArrowRight size={17} />
            </>
          )}
        </button>

        <p className="text-center text-xs leading-5 text-gray-400">
          By creating an account, you agree to use Cognify responsibly.
        </p>
      </form>

      {/* Login Link */}
      <p className="mt-7 text-center text-sm text-gray-500">
        Already registered?{" "}
        <Link
          to="/login"
          className="font-bold text-purple-700 transition hover:text-purple-900"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  );
}
