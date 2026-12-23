
import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import {
  BookOpen,
  GraduationCap,
  Users,
  ClipboardList,
  Plus,
  PlayCircle,
  ChartNoAxesCombined,
  User,
  Mail,
  LogOut,
  Loader2,
  Settings,
  AlertCircle,
  StickyNote,
  Video,
  LockKeyhole,
  ArrowRight,
  ShieldCheck,
  Menu,
  X,
  CheckCircle,
} from "lucide-react";

import {
  authAPI,
  enrollmentAPI,
  progressAPI,
  studentDashboardAPI,
  videoAPI,
} from "../services/api";

export default function Dashboard({ user, onLogout, onLogin }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(!user);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [error, setError] = useState("");

  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  const [studentStats, setStudentStats] = useState({
    enrolledCourses: 0,
    completedCourses: 0,
    quizzesAttempted: 0,
  });

  const [courseProgress, setCourseProgress] = useState([]);

  const displayUser = profile || user;
  const userRole = String(displayUser?.role || "").toLowerCase();
  const isInstructor = ["instructor", "admin"].includes(userRole);

  const navItemClass = (to) => {
    const active = pathname === to;
    return `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      active
        ? "bg-purple-50 font-semibold text-purple-700 shadow-xs"
        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
    }`;
  };

  // =====================================
  // LOAD PROFILE
  // =====================================

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        if (!user) setLoading(true);
        setError("");

        const result = await authAPI.getProfile();
        const userData = result.user || result;

        if (!active) return;

        setProfile(userData);
        onLogin?.(userData);
      } catch (err) {
        if (!active) return;

        const authErrors = [
          "Please login first",
          "Invalid or expired token",
          "Invalid user or inactive account",
        ];

        if (authErrors.includes(err.message)) {
          onLogout?.();
          navigate("/login", { replace: true });
          return;
        }

        setError(err.message || "Unable to load profile.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [navigate, onLogin, onLogout, user]);

  // =====================================
  // LOAD STUDENT STATISTICS AND PROGRESS
  // =====================================

  useEffect(() => {
    if (!displayUser || isInstructor) return;

    let active = true;

    async function loadStatistics() {
      try {
        setStatsLoading(true);
        setStatsError("");

        const [enrollmentResponse, dashboardResponse] = await Promise.all([
          enrollmentAPI.getMyCourses(),
          studentDashboardAPI.getStats(),
        ]);

        const enrollments = Array.isArray(enrollmentResponse.enrollments)
          ? enrollmentResponse.enrollments
          : [];

        const validEnrollments = enrollments.filter(
          (item) => item.course?._id
        );

        const progressResults = await Promise.all(
          validEnrollments.map(async (item) => {
            const course = item.course;
            const courseId = course._id;

            try {
              const [progressResponse, videoResponse] = await Promise.all([
                progressAPI.getCourseProgress(courseId),
                videoAPI.getByCourse(courseId),
              ]);

              const progress = progressResponse.progress;

              const publishedVideos = (videoResponse.videos || []).filter(
                (video) =>
                  video.isPublished === true ||
                  video.isPublished === "true"
              );

              const totalVideos =
                Number(progress?.totalVideos) || publishedVideos.length;

              const completedCount = Number(
                progress?.completedCount ??
                  progress?.completedVideos?.length ??
                  0
              );

              const percentage = totalVideos
                ? Math.min(
                    100,
                    Math.round((completedCount / totalVideos) * 100)
                  )
                : 0;

              return {
                courseId,
                title: course.title || "Untitled Course",
                totalVideos,
                completedCount,
                percentage,
                isCompleted:
                  totalVideos > 0 &&
                  (progress?.isCompleted === true || percentage >= 100),
              };
            } catch (err) {
              console.error(
                `Unable to load progress for ${course.title}:`,
                err
              );

              return {
                courseId,
                title: course.title || "Untitled Course",
                totalVideos: 0,
                completedCount: 0,
                percentage: 0,
                isCompleted: false,
              };
            }
          })
        );

        const completedCourses = progressResults.filter(
          (item) => item.isCompleted
        ).length;

        const dashboard = dashboardResponse.dashboard || {};

        if (!active) return;

        setCourseProgress(progressResults);

        setStudentStats({
          enrolledCourses: validEnrollments.length,
          completedCourses,
          quizzesAttempted: Number(dashboard.quizzesAttempted || 0),
        });
      } catch (err) {
        if (active) {
          setStatsError(err.message || "Unable to load statistics.");
        }
      } finally {
        if (active) setStatsLoading(false);
      }
    }

    loadStatistics();

    return () => {
      active = false;
    };
  }, [displayUser?._id, displayUser?.id, isInstructor]);

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await authAPI.logout();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setProfile(null);
      onLogout?.();
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  };

  const stats = isInstructor
    ? [
        { label: "My Courses", value: "—", icon: BookOpen },
        { label: "Total Students", value: "—", icon: Users },
        { label: "Total Lessons", value: "—", icon: Video },
        { label: "Total Quizzes", value: "—", icon: ClipboardList },
      ]
    : [
        {
          label: "Enrolled Courses",
          value: studentStats.enrolledCourses,
          icon: BookOpen,
        },
        {
          label: "Completed Courses",
          value: studentStats.completedCourses,
          icon: GraduationCap,
        },
        {
          label: "Quizzes Attempted",
          value: studentStats.quizzesAttempted,
          icon: ClipboardList,
        },
      ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="text-center">
          <Loader2 size={36} className="mx-auto animate-spin text-purple-700" />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  const brandTarget = isInstructor ? "/instructor-dashboard" : "/dashboard";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="mb-8 flex items-center justify-between px-2">
          <Link to={brandTarget} className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-700 to-indigo-600 text-white shadow-sm">
              <GraduationCap size={22} />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Cognify
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <p className="mb-2.5 px-3.5 text-[11px] font-bold tracking-widest text-slate-400">
          MAIN MENU
        </p>

        <nav className="flex flex-col gap-1">
          {isInstructor ? (
            <>
              <Link
                to="/instructor-dashboard"
                className={navItemClass("/instructor-dashboard")}
              >
                <GraduationCap size={18} />
                Instructor Dashboard
              </Link>
              <Link
                to="/create-course"
                className={navItemClass("/create-course")}
              >
                <Plus size={18} />
                Create Course
              </Link>
              <Link to="/my-courses" className={navItemClass("/my-courses")}>
                <BookOpen size={18} />
                My Courses
              </Link>
              <Link to="/videos" className={navItemClass("/videos")}>
                <Video size={18} />
                Manage Videos
              </Link>
              <Link to="/quizzes" className={navItemClass("/quizzes")}>
                <ClipboardList size={18} />
                Manage Quizzes
              </Link>
              <Link to="/notes" className={navItemClass("/notes")}>
                <StickyNote size={18} />
                Notes
              </Link>
            </>
          ) : (
            <>
              <Link to="/dashboard" className={navItemClass("/dashboard")}>
                <ChartNoAxesCombined size={18} />
                Dashboard
              </Link>
              <Link to="/courses" className={navItemClass("/courses")}>
                <BookOpen size={18} />
                Explore Courses
              </Link>
              <Link to="/my-courses" className={navItemClass("/my-courses")}>
                <PlayCircle size={18} />
                My Courses
              </Link>
              <Link to="/videos" className={navItemClass("/videos")}>
                <Video size={18} />
                Video Library
              </Link>
              <Link to="/quizzes" className={navItemClass("/quizzes")}>
                <ClipboardList size={18} />
                Quizzes
              </Link>
              <Link to="/notes" className={navItemClass("/notes")}>
                <StickyNote size={18} />
                My Notes
              </Link>
            </>
          )}
        </nav>

        <div className="mt-7 border-t border-slate-100 pt-5">
          <p className="mb-2.5 px-3.5 text-[11px] font-bold tracking-widest text-slate-400">
            ACCOUNT
          </p>

          <nav className="flex flex-col gap-1">
            <Link to="/profile" className={navItemClass("/profile")}>
              <User size={18} />
              My Profile
            </Link>
            <Link
              to="/update-account"
              className={navItemClass("/update-account")}
            >
              <Settings size={18} />
              Update Account
            </Link>
            <Link
              to="/update-password"
              className={navItemClass("/update-password")}
            >
              <LockKeyhole size={18} />
              Change Password
            </Link>
          </nav>
        </div>
      </div>

      <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-700">
            {displayUser?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-800">
              {displayUser?.name || "User"}
            </p>
            <p className="text-xs capitalize text-slate-500">
              {userRole || "student"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
        >
          {loggingOut ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <LogOut size={17} />
          )}
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f7fb] md:flex">
      {/* DESKTOP SIDEBAR */}

      <aside className="hidden border-r border-slate-200/70 bg-white md:fixed md:inset-y-0 md:left-0 md:block md:w-64 md:overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* MOBILE MENU */}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] overflow-y-auto bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* MAIN CONTENT */}

      <main className="min-w-0 flex-1 p-5 sm:p-8 md:ml-64">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-xs md:hidden"
              >
                <Menu size={20} />
              </button>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  {isInstructor ? "Instructor Dashboard" : "Dashboard"}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Welcome back, {displayUser?.name || "User"}!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200/70 bg-white px-4 py-2.5 shadow-xs">
              <ShieldCheck size={18} className="text-purple-700" />
              <span className="text-sm font-semibold capitalize text-slate-700">
                {userRole || "student"}
              </span>
            </div>
          </header>

          {error && (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {/* BANNER */}

          <section className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 p-6 text-white shadow-md shadow-purple-700/15 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-xs font-bold tracking-widest text-purple-200">
                  {isInstructor ? "INSTRUCTOR PANEL" : "STUDENT LEARNING SPACE"}
                </p>

                <h2 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
                  {isInstructor
                    ? "Create. Teach. Inspire."
                    : "Keep learning, keep growing."}
                </h2>

                <p className="mt-2.5 text-sm leading-6 text-purple-100">
                  {isInstructor
                    ? "Create courses, manage lessons, and help students build new skills."
                    : "Explore courses, attend lessons, and improve your knowledge every day."}
                </p>

                <Link
                  to={isInstructor ? "/create-course" : "/courses"}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-purple-700 transition hover:bg-purple-50"
                >
                  {isInstructor ? "Create New Course" : "Explore Courses"}
                  <ArrowRight size={17} />
                </Link>
              </div>

              <div className="hidden rounded-full bg-white/10 p-7 sm:block">
                <GraduationCap size={80} />
              </div>
            </div>
          </section>

          {/* STATISTICS */}

          <section className="mb-9">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-slate-900">
                {isInstructor ? "Teaching Overview" : "Learning Overview"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isInstructor
                  ? "Overview of your teaching activities."
                  : "Track your learning progress."}
              </p>
            </div>

            {statsError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={17} className="mr-2 inline" />
                {statsError}
              </div>
            )}

            <div
              className={`grid gap-5 ${
                isInstructor
                  ? "sm:grid-cols-2 xl:grid-cols-4"
                  : "sm:grid-cols-2 xl:grid-cols-3"
              }`}
            >
              {stats.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                      <Icon size={21} />
                    </div>

                    <p className="text-sm font-medium text-slate-500">
                      {item.label}
                    </p>

                    <h3 className="mt-1.5 text-3xl font-extrabold text-slate-900">
                      {!isInstructor && statsLoading ? "..." : item.value}
                    </h3>
                  </div>
                );
              })}
            </div>
          </section>

          {/* COURSE PROGRESS - STUDENT ONLY */}

          {!isInstructor && (
            <section className="mb-9">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    My Course Progress
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    See how much of each course you have completed.
                  </p>
                </div>

                <Link
                  to="/my-courses"
                  className="inline-flex items-center gap-2 text-sm font-bold text-purple-700 hover:text-purple-900"
                >
                  My Courses
                  <ArrowRight size={17} />
                </Link>
              </div>

              {statsLoading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <Loader2
                    size={26}
                    className="mx-auto animate-spin text-purple-600"
                  />
                  <p className="mt-3 text-sm text-slate-500">
                    Loading course progress...
                  </p>
                </div>
              ) : courseProgress.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <BookOpen
                    size={32}
                    className="mx-auto text-purple-400"
                  />
                  <p className="mt-3 font-semibold text-slate-800">
                    No enrolled courses yet
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Enroll in a course to start learning.
                  </p>
                  <Link
                    to="/courses"
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
                  >
                    Explore Courses
                    <ArrowRight size={16} />
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4">
                  {courseProgress.map((item) => (
                    <div
                      key={item.courseId}
                      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-slate-900">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.completedCount} of {item.totalVideos} lessons completed
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {item.isCompleted && (
                            <CheckCircle
                              size={18}
                              className="text-green-600"
                            />
                          )}
                          <span
                            className={`text-lg font-extrabold ${
                              item.isCompleted
                                ? "text-green-600"
                                : "text-purple-700"
                            }`}
                          >
                            {item.percentage}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            item.isCompleted
                              ? "bg-green-500"
                              : "bg-purple-600"
                          }`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>

                      <p className="mt-3 text-xs font-medium text-slate-500">
                        {item.isCompleted
                          ? "Course completed!"
                          : item.completedCount > 0
                            ? "Keep going! You are making progress."
                            : "Not started yet. Start watching your lessons."}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ACCOUNT INFO */}

          <section className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">
              Account Information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your registered account details.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                <User size={20} className="text-purple-700" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Full Name</p>
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {displayUser?.name || "Not available"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                <Mail size={20} className="text-purple-700" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Email Address</p>
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {displayUser?.email || "Not available"}
                  </p>
                </div>
              </div>
            </div>

            <Link
              to="/profile"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-purple-700 hover:text-purple-900"
            >
              View Profile
              <ArrowRight size={17} />
            </Link>
          </section>
        </div>
      </main>
    </div>
  );
}
