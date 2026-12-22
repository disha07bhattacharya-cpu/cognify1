
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authAPI } from "../services/api";
import {
  User,
  Mail,
  ShieldCheck,
  LogOut,
  Loader2,
  BookOpen,
  ArrowLeft,
} from "lucide-react";

export default function Profile({ user, onLogout }) {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    authAPI.getProfile()
      .then((result) => {
        if (active) setProfile(result.user);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    setError("");
    setLoggingOut(true);

    try {
      await api("/api/auth/logout", { method: "POST" });
      onLogout();
      navigate("/login");
    } catch (err) {
      setError(err.message || "Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={38} className="animate-spin text-purple-700" />
          <p className="text-sm font-medium text-gray-500">
            Loading your profile...
          </p>
        </div>
      </main>
    );
  }

  if (!profile && error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7fb] px-5">
        <div className="w-full max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-red-600">{error}</p>
          <Link
            to="/login"
            className="mt-5 inline-block rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white hover:bg-purple-800"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  if (!profile) return null;

  const initials = profile.name
    ? profile.name
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl">

        {/* Back Link */}
        <Link
          to="/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-purple-700"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* Heading */}
        <div className="mb-8">
          <span className="text-xs font-extrabold tracking-[2px] text-purple-700">
            ACCOUNT SETTINGS
          </span>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            My Profile
          </h1>

          <p className="mt-2 text-sm text-gray-500 sm:text-base">
            Manage and view your Cognify account information.
          </p>
        </div>

        {/* Profile Card */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          {/* Profile Banner */}
          <div className="h-36 bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 sm:h-44" />

          <div className="px-6 pb-8 sm:px-9">

            {/* Avatar */}
            <div className="-mt-14 mb-5 flex items-end justify-between">
              <div className="flex h-28 w-28 items-center justify-center rounded-2xl border-4 border-white bg-purple-100 text-3xl font-extrabold text-purple-700 shadow-md">
                {initials}
              </div>

              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
                <ShieldCheck size={15} />
                Account Active
              </span>
            </div>

            {/* Name and Role */}
            <h2 className="text-2xl font-extrabold text-gray-900">
              {profile.name}
            </h2>

            <p className="mt-1 text-sm capitalize text-gray-500">
              {profile.role}
            </p>

            {/* Error */}
            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Information */}
            <div className="mt-8 border-t border-gray-100 pt-7">
              <h3 className="mb-5 text-lg font-bold text-gray-900">
                Personal Information
              </h3>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                {/* Name */}
                <div className="rounded-xl bg-gray-50 p-5">
                  <div className="mb-3 flex items-center gap-2 text-purple-700">
                    <User size={19} />
                    <span className="text-xs font-bold uppercase tracking-wide">
                      Full Name
                    </span>
                  </div>

                  <p className="break-words font-semibold text-gray-900">
                    {profile.name || "Not available"}
                  </p>
                </div>

                {/* Email */}
                <div className="rounded-xl bg-gray-50 p-5">
                  <div className="mb-3 flex items-center gap-2 text-purple-700">
                    <Mail size={19} />
                    <span className="text-xs font-bold uppercase tracking-wide">
                      Email Address
                    </span>
                  </div>

                  <p className="break-all font-semibold text-gray-900">
                    {profile.email || "Not available"}
                  </p>
                </div>

                {/* Role */}
                <div className="rounded-xl bg-gray-50 p-5 sm:col-span-2">
                  <div className="mb-3 flex items-center gap-2 text-purple-700">
                    <ShieldCheck size={19} />
                    <span className="text-xs font-bold uppercase tracking-wide">
                      Account Type
                    </span>
                  </div>

                  <p className="font-semibold capitalize text-gray-900">
                    {profile.role || "Student"}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Link */}
            <div className="mt-7 rounded-xl border border-purple-100 bg-purple-50 p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white p-3 text-purple-700">
                  <BookOpen size={22} />
                </div>

                <div className="flex-1">
                  <h3 className="text-sm font-bold text-gray-900">
                    Continue Learning
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Explore courses and improve your skills.
                  </p>
                </div>

                <Link
                  to="/courses"
                  className="text-sm font-bold text-purple-700 hover:text-purple-900"
                >
                  Explore
                </Link>
              </div>
            </div>

            {/* Logout */}
            <div className="mt-8 border-t border-gray-100 pt-7">
              <button
                onClick={logout}
                disabled={loggingOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loggingOut ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Logging out...
                  </>
                ) : (
                  <>
                    <LogOut size={18} />
                    Logout
                  </>
                )}
              </button>
            </div>

          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          Cognify Learning Platform
        </p>
      </div>
    </main>
  );
}
