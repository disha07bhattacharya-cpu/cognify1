
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../services/api";
import {
  User,
  Mail,
  Save,
  Loader2,
  ArrowLeft,
} from "lucide-react";

export default function UpdateAccount({ user, onLogin }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const result = await api("/api/auth/update-account", {
        method: "PUT",
        body: JSON.stringify(form),
      });

      if (onLogin) {
        onLogin(result.user);
      }

      setSuccess("Account updated successfully.");

      setTimeout(() => {
        navigate("/profile");
      }, 1000);
    } catch (err) {
      setError(err.message || "Failed to update account.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-sm text-gray-800 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-100";

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/profile"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-purple-700"
        >
          <ArrowLeft size={17} />
          Back to Profile
        </Link>

        <div className="mb-8">
          <span className="text-xs font-extrabold tracking-[2px] text-purple-700">
            ACCOUNT SETTINGS
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-gray-900">
            Update Account
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Change your name or email address.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
        >
          <div>
            <label className="text-sm font-semibold text-gray-700">
              Full Name
            </label>
            <div className="relative">
              <User
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your name"
                required
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700">
              Email Address
            </label>
            <div className="relative">
              <Mail
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save size={18} />
                Save Changes
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
