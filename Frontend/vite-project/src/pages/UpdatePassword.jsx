
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import {
  Lock,
  Save,
  Loader2,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";

export default function UpdatePassword() {
  const [form, setForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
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

    if (form.newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (form.oldPassword === form.newPassword) {
      setError("New password must be different from your current password.");
      return;
    }

    setLoading(true);

    try {
      await api("/api/auth/update-password", {
        method: "PUT",
        body: JSON.stringify({
          oldPassword: form.oldPassword,
          newPassword: form.newPassword,
        }),
      });

      setSuccess("Password updated successfully.");

      setForm({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setError(err.message || "Failed to update password.");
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
            SECURITY SETTINGS
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-gray-900">
            Update Password
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Keep your Cognify account secure.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="rounded-xl bg-purple-50 p-4">
            <div className="flex items-center gap-3">
              <ShieldCheck size={23} className="text-purple-700" />
              <p className="text-sm leading-6 text-purple-800">
                Choose a strong password with at least 8 characters.
              </p>
            </div>
          </div>

          {[
            {
              name: "oldPassword",
              label: "Current Password",
              placeholder: "Enter current password",
            },
            {
              name: "newPassword",
              label: "New Password",
              placeholder: "Enter new password",
            },
            {
              name: "confirmPassword",
              label: "Confirm New Password",
              placeholder: "Re-enter new password",
            },
          ].map((field) => (
            <div key={field.name}>
              <label className="text-sm font-semibold text-gray-700">
                {field.label}
              </label>

              <div className="relative">
                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="password"
                  name={field.name}
                  value={form[field.name]}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  autoComplete="new-password"
                  required
                  className={inputClass}
                />
              </div>
            </div>
          ))}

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
                Updating Password...
              </>
            ) : (
              <>
                <Save size={18} />
                Update Password
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
