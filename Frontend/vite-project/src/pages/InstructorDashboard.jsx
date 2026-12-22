
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Users,
  Video,
  ClipboardList,
  Loader2,
  AlertCircle,
  RefreshCw,
  Plus,
  ArrowRight,
  GraduationCap,
} from "lucide-react";

import { instructorDashboardAPI } from "../services/api";

export default function InstructorDashboard({ user }) {
  const [stats, setStats] = useState({
    totalCourses: 0,
    totalEnrollments: 0,
    totalVideos: 0,
    totalQuizzes: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await instructorDashboardAPI.getStats();

      setStats({
        totalCourses: response.dashboard?.totalCourses || 0,
        totalEnrollments: response.dashboard?.totalEnrollments || 0,
        totalVideos: response.dashboard?.totalVideos || 0,
        totalQuizzes: response.dashboard?.totalQuizzes || 0,
      });
    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const statCards = [
    {
      title: "Total Courses",
      value: stats.totalCourses,
      icon: BookOpen,
      color: "bg-purple-100 text-purple-700",
      description: "Courses created by you",
    },
    {
      title: "Total Students",
      value: stats.totalEnrollments,
      icon: Users,
      color: "bg-blue-100 text-blue-700",
      description: "Total course enrollments",
    },
    {
      title: "Total Videos",
      value: stats.totalVideos,
      icon: Video,
      color: "bg-green-100 text-green-700",
      description: "Videos in your courses",
    },
    {
      title: "Total Quizzes",
      value: stats.totalQuizzes,
      icon: ClipboardList,
      color: "bg-orange-100 text-orange-700",
      description: "Quizzes in your courses",
    },
  ];

  const quickActions = [
    {
      title: "Manage Courses",
      description: "Create and manage your courses.",
      icon: BookOpen,
      link: "/courses",
      color: "text-purple-700 bg-purple-50",
    },
    {
      title: "Manage Videos",
      description: "Add learning videos to your courses.",
      icon: Video,
      link: "/videos",
      color: "text-green-700 bg-green-50",
    },
    {
      title: "Manage Quizzes",
      description: "Create quizzes and test students.",
      icon: ClipboardList,
      link: "/quizzes",
      color: "text-orange-700 bg-orange-50",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      {/* Header */}
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
            >
              <GraduationCap size={22} />
            </Link>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 sm:text-2xl">
                Instructor Dashboard
              </h1>
              <p className="text-sm text-gray-500">
                Manage your teaching activities.
              </p>
            </div>
          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {/* Welcome Section */}
        <section className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-purple-200">
                WELCOME BACK
              </p>

              <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                Hello, {user?.name || "Instructor"}!
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-purple-100">
                Here's an overview of your courses, students and learning
                content. Keep building great learning experiences.
              </p>
            </div>

            <div className="hidden rounded-2xl bg-white/15 p-5 sm:block">
              <GraduationCap size={55} />
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            <span>{error}</span>

            <button
              onClick={loadDashboard}
              className="ml-auto font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900">
              Overview
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your teaching statistics at a glance.
            </p>
          </div>

          {loading ? (
            <div className="flex min-h-52 items-center justify-center rounded-2xl bg-white">
              <Loader2
                size={35}
                className="animate-spin text-purple-700"
              />
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`rounded-xl p-3 ${item.color}`}>
                        <Icon size={23} />
                      </div>

                      <span className="text-xs font-medium text-gray-400">
                        Overview
                      </span>
                    </div>

                    <h3 className="mt-5 text-sm font-semibold text-gray-500">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-3xl font-extrabold text-gray-900">
                      {item.value}
                    </p>

                    <p className="mt-2 text-xs text-gray-400">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900">
              Quick Actions
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Quickly access your teaching tools.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.title}
                  to={action.link}
                  className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${action.color}`}>
                      <Icon size={24} />
                    </div>

                    <ArrowRight
                      size={20}
                      className="text-gray-300 transition group-hover:translate-x-1 group-hover:text-purple-700"
                    />
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-gray-900">
                    {action.title}
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    {action.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Create Course CTA */}
        <section className="mt-10 rounded-2xl border border-purple-100 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">
                Ready to create something new?
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Add a new course and start teaching students.
              </p>
            </div>

            <Link
              to="/create-course"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white hover:bg-purple-800"
            >
              <Plus size={18} />
              Create Course
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
