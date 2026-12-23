
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  GraduationCap,
  Users,
  ClipboardList,
  Plus,
  PlayCircle,
  ChartNoAxesCombined,
  Clock,
  ArrowRight,
  Search,
  User,
  Mail,
  ShieldCheck,
  LockKeyhole,
  LogOut,
  Loader2,
  Settings,
  AlertCircle,
  StickyNote,
  Video,
  X,
  RefreshCw,
} from "lucide-react";

import {
  authAPI,
  courseAPI,
  videoAPI,
  progressAPI,
  enrollmentAPI,
  studentDashboardAPI,
} from "../services/api";

export default function Dashboard({ user, onLogout, onLogin }) {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const [freeVideos, setFreeVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [videosError, setVideosError] = useState("");

  const [selectedVideo, setSelectedVideo] = useState(null);

  // Video progress
  const [courseProgress, setCourseProgress] = useState(null);
  const [completedVideoIds, setCompletedVideoIds] = useState([]);
  const [progressSaving, setProgressSaving] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");

  // Student statistics
  const [studentStats, setStudentStats] = useState({
    enrolledCourses: 0,
    completedCourses: 0,
    quizzesAttempted: null,
    learningHours: null,
  });

  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  const displayUser = profile || user;
  const userRole = String(displayUser?.role || "").toLowerCase();
  const isInstructor = ["instructor", "admin"].includes(userRole);

  const sidebarLink =
    "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-500 transition hover:bg-purple-50 hover:text-purple-700";

  // ======================================
  // LOAD USER PROFILE
  // ======================================

  useEffect(() => {
    let active = true;

    const getProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await authAPI.getProfile();
        const userData = result.user || result;

        if (!active) return;

        setProfile(userData);
        onLogin?.(userData);
      } catch (err) {
        if (!active) return;

        console.error("Dashboard profile error:", err);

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
    };

    getProfile();

    return () => {
      active = false;
    };
  }, [navigate, onLogin, onLogout]);

  // ======================================
  // LOAD REAL STUDENT STATISTICS
  // ======================================

  useEffect(() => {
    if (!displayUser || isInstructor) {
      setStatsLoading(false);
      return;
    }

    let active = true;

    const loadStudentStats = async () => {
      try {
        setStatsLoading(true);
        setStatsError("");

        // Fetch enrollments and dashboard statistics
        const [enrollmentResponse, dashboardResponse] =
          await Promise.all([
            enrollmentAPI.getMyCourses(),
            studentDashboardAPI.getStats(),
          ]);

        const enrollments = Array.isArray(
          enrollmentResponse.enrollments
        )
          ? enrollmentResponse.enrollments
          : [];

        const validEnrollments = enrollments.filter(
          (enrollment) => enrollment.course?._id
        );

        // Fetch progress for enrolled courses
        const progressResults = await Promise.all(
          validEnrollments.map(async (enrollment) => {
            try {
              const result = await progressAPI.getCourseProgress(
                enrollment.course._id
              );

              return result.progress || null;
            } catch (err) {
              console.error(
                `Progress error for ${enrollment.course.title}:`,
                err
              );

              return null;
            }
          })
        );

        const completedCourses = progressResults.filter(
          (progress) =>
            progress &&
            (
              progress.isCompleted === true ||
              Number(progress.percentage) >= 100
            )
        ).length;

        const dashboard = dashboardResponse.dashboard || {};

        if (!active) return;

        setStudentStats({
          enrolledCourses: validEnrollments.length,
          completedCourses,
          quizzesAttempted: Number(
            dashboard.quizzesAttempted || 0
          ),
          learningHours: null,
        });
      } catch (err) {
        console.error("Student statistics error:", err);

        if (active) {
          setStatsError(
            err.message || "Unable to load learning statistics."
          );
        }
      } finally {
        if (active) setStatsLoading(false);
      }
    };

    loadStudentStats();

    return () => {
      active = false;
    };
  }, [displayUser?._id, displayUser?.id, isInstructor]);

  // ======================================
  // LOAD FREE COURSE VIDEOS
  // ======================================

  useEffect(() => {
    let active = true;

    const loadFreeCourseVideos = async () => {
      if (!displayUser || isInstructor) {
        setFreeVideos([]);
        setVideosLoading(false);
        return;
      }

      try {
        setVideosLoading(true);
        setVideosError("");
        setFreeVideos([]);

        const courseResponse = await courseAPI.getAll();

        const courses = Array.isArray(courseResponse.courses)
          ? courseResponse.courses
          : [];

        const freeCourses = courses.filter(
          (course) =>
            course.isPublished === true &&
            Number(course.price) === 0
        );

        const videoResponses = await Promise.all(
          freeCourses.map(async (course) => {
            try {
              const response = await videoAPI.getByCourse(course._id);

              const courseVideos = Array.isArray(response.videos)
                ? response.videos
                : [];

              return courseVideos
                .filter(
                  (video) =>
                    video.isPublished === true ||
                    video.isPublished === "true"
                )
                .map((video) => ({
                  ...video,
                  courseTitle: course.title,
                  courseId: course._id,
                }));
            } catch (err) {
              console.error(
                `Unable to fetch videos for ${course.title}:`,
                err
              );

              return [];
            }
          })
        );

        if (active) {
          setFreeVideos(videoResponses.flat());
        }
      } catch (err) {
        console.error("FREE VIDEO FETCH ERROR:", err);

        if (active) {
          setVideosError(
            err.message || "Unable to load free course videos."
          );
        }
      } finally {
        if (active) {
          setVideosLoading(false);
        }
      }
    };

    loadFreeCourseVideos();

    return () => {
      active = false;
    };
  }, [displayUser?._id, displayUser?.id, userRole, isInstructor]);

  // ======================================
  // LOAD SAVED COURSE PROGRESS
  // ======================================

  useEffect(() => {
    if (!selectedVideo?.courseId) {
      setCourseProgress(null);
      setCompletedVideoIds([]);
      setProgressMessage("");
      return;
    }

    let active = true;

    const fetchProgress = async () => {
      try {
        setCourseProgress(null);
        setCompletedVideoIds([]);
        setProgressMessage("");

        const result = await progressAPI.getCourseProgress(
          selectedVideo.courseId
        );

        if (!active) return;

        const progress = result.progress || null;

        setCourseProgress(progress);

        const completedIds = (
          progress?.completedVideos || []
        )
          .map((video) =>
            typeof video === "string" ? video : video?._id
          )
          .filter(Boolean);

        setCompletedVideoIds(completedIds);
      } catch (err) {
        console.error("Failed to load course progress:", err);
      }
    };

    fetchProgress();

    return () => {
      active = false;
    };
  }, [selectedVideo?.courseId]);

  // ======================================
  // MARK VIDEO AS COMPLETED
  // ======================================

  const handleVideoCompleted = async (video) => {
    if (!video?._id || !video?.courseId || progressSaving) {
      return;
    }

    if (completedVideoIds.includes(video._id)) {
      setProgressMessage("This lesson is already completed.");
      return;
    }

    try {
      setProgressSaving(true);
      setProgressMessage("");

      const result = await progressAPI.markVideoCompleted(
        video.courseId,
        video._id
      );

      if (result.progress) {
        setCourseProgress(result.progress);

        const completedIds = (
          result.progress.completedVideos || []
        )
          .map((id) =>
            typeof id === "string" ? id : id?._id
          )
          .filter(Boolean);

        setCompletedVideoIds(completedIds);
      } else {
        setCompletedVideoIds((previous) => [
          ...previous,
          video._id,
        ]);
      }

      setProgressMessage(
        result.message || "Lesson completed successfully!"
      );

      // Refresh actual course completion count
      if (result.progress?.isCompleted) {
        const enrollmentResponse =
          await enrollmentAPI.getMyCourses();

        const enrollments = Array.isArray(
          enrollmentResponse.enrollments
        )
          ? enrollmentResponse.enrollments
          : [];

        const validEnrollments = enrollments.filter(
          (enrollment) => enrollment.course?._id
        );

        const progressResults = await Promise.all(
          validEnrollments.map(async (enrollment) => {
            try {
              const response =
                await progressAPI.getCourseProgress(
                  enrollment.course._id
                );

              return response.progress || null;
            } catch {
              return null;
            }
          })
        );

        const completedCourses = progressResults.filter(
          (progress) =>
            progress &&
            (
              progress.isCompleted === true ||
              Number(progress.percentage) >= 100
            )
        ).length;

        setStudentStats((previous) => ({
          ...previous,
          completedCourses,
        }));
      }
    } catch (err) {
      console.error("Video completion error:", err);

      setProgressMessage(
        err.message || "Unable to save lesson progress."
      );
    } finally {
      setProgressSaving(false);
    }
  };

  // ======================================
  // LOGOUT
  // ======================================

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

  // ======================================
  // STATISTICS DISPLAY
  // ======================================

  const stats = isInstructor
    ? [
        { label: "My Courses", value: "—", icon: BookOpen },
        { label: "Total Students", value: "—", icon: Users },
        { label: "Total Lessons", value: "—", icon: PlayCircle },
        { label: "Quizzes", value: "—", icon: ClipboardList },
      ]
    : [
        {
          label: "Enrolled Courses",
          value: statsLoading
            ? "..."
            : String(studentStats.enrolledCourses).padStart(2, "0"),
          icon: BookOpen,
        },
        {
          label: "Completed Courses",
          value: statsLoading
            ? "..."
            : String(studentStats.completedCourses).padStart(2, "0"),
          icon: GraduationCap,
        },
        {
          label: "Quizzes Attempted",
          value: statsLoading
            ? "..."
            : studentStats.quizzesAttempted === null
              ? "Not tracked"
              : String(studentStats.quizzesAttempted),
          icon: ClipboardList,
        },
        {
          label: "Learning Hours",
          value: statsLoading
            ? "..."
            : studentStats.learningHours === null
              ? "Not tracked"
              : `${studentStats.learningHours}h`,
          icon: Clock,
        },
      ];

  // ======================================
  // VIDEO DURATION
  // ======================================

  const formatDuration = (seconds) => {
    if (!seconds) return "Video lesson";

    const totalSeconds = Math.floor(seconds);
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  };

  // ======================================
  // LOADING SCREEN
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="text-center">
          <Loader2
            className="mx-auto animate-spin text-purple-700"
            size={38}
          />

          <p className="mt-3 text-sm text-gray-500">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] md:flex">

      {/* SIDEBAR */}

      <aside className="flex w-full flex-col bg-white p-5 shadow-sm md:fixed md:inset-y-0 md:left-0 md:w-64 md:overflow-y-auto md:border-r md:border-gray-100 md:shadow-none">

        <Link
          to="/dashboard"
          className="mb-10 flex items-center gap-3 px-3 pt-2"
        >
          <div className="rounded-xl bg-purple-100 p-2 text-purple-700">
            <GraduationCap size={27} />
          </div>

          <span className="text-2xl font-extrabold tracking-tight text-gray-900">
            Cognify
          </span>
        </Link>

        <p className="mb-3 px-4 text-xs font-bold tracking-widest text-gray-400">
          MENU
        </p>

        <nav className="flex flex-col gap-2">

          <Link
            className={`${sidebarLink} bg-purple-50 font-semibold text-purple-700`}
            to="/dashboard"
          >
            <ChartNoAxesCombined size={19} />
            Dashboard
          </Link>

          {isInstructor && (
            <Link to="/instructor-dashboard" className={sidebarLink}>
              <GraduationCap size={19} />
              Instructor Dashboard
            </Link>
          )}

          <Link className={sidebarLink} to="/courses">
            <BookOpen size={19} />
            Explore Courses
          </Link>

          <Link to="/videos" className={sidebarLink}>
            <Video size={19} />
            Video Library
          </Link>

          {isInstructor ? (
            <>
              <Link className={sidebarLink} to="/create-course">
                <Plus size={19} />
                Create Course
              </Link>

              <Link className={sidebarLink} to="/my-courses">
                <GraduationCap size={19} />
                My Courses
              </Link>

              <Link className={sidebarLink} to="/quizzes">
                <ClipboardList size={19} />
                Manage Quizzes
              </Link>

              <Link className={sidebarLink} to="/notes">
                <StickyNote size={19} />
                Notes
              </Link>
            </>
          ) : (
            <>
              <Link className={sidebarLink} to="/my-learning">
                <PlayCircle size={19} />
                My Learning
              </Link>

              <Link className={sidebarLink} to="/quizzes">
                <ClipboardList size={19} />
                Quizzes
              </Link>

              <Link className={sidebarLink} to="/notes">
                <StickyNote size={19} />
                My Notes
              </Link>
            </>
          )}
        </nav>

        {/* ACCOUNT */}

        <div className="mt-8 border-t border-gray-100 pt-6">
          <p className="mb-3 px-4 text-xs font-bold tracking-widest text-gray-400">
            ACCOUNT
          </p>

          <nav className="flex flex-col gap-2">
            <Link className={sidebarLink} to="/profile">
              <User size={19} />
              My Profile
            </Link>

            <Link className={sidebarLink} to="/update-account">
              <Settings size={19} />
              Update Account
            </Link>

            <Link className={sidebarLink} to="/update-password">
              <LockKeyhole size={19} />
              Change Password
            </Link>
          </nav>

          <div className="mt-5 flex items-center gap-3 rounded-xl border border-gray-100 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-700">
              {displayUser?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="min-w-0 flex-1">
              <strong className="block truncate text-sm text-gray-800">
                {displayUser?.name || "User"}
              </strong>

              <small className="capitalize text-gray-400">
                {displayUser?.role || "Student"}
              </small>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-4 flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <LogOut size={18} />
            )}

            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="min-w-0 flex-1 p-5 sm:p-8 md:ml-64">

        {/* HEADER */}

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
              Dashboard
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Welcome back, {displayUser?.name || "Learner"} 👋
            </p>
          </div>

          <Link
            to="/courses"
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-purple-300 hover:text-purple-700"
          >
            <Search size={18} />
            Explore
          </Link>
        </header>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {/* ACCOUNT OVERVIEW */}

        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Account Overview
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Your registered account information.
              </p>
            </div>

            <ShieldCheck className="text-purple-700" size={27} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
              <User className="text-purple-700" size={20} />

              <div className="min-w-0">
                <p className="text-xs text-gray-400">Full Name</p>

                <p className="truncate text-sm font-semibold text-gray-800">
                  {displayUser?.name || "Not available"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
              <Mail className="text-purple-700" size={20} />

              <div className="min-w-0">
                <p className="text-xs text-gray-400">Email Address</p>

                <p className="truncate text-sm font-semibold text-gray-800">
                  {displayUser?.email || "Not available"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/update-account"
              className="rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-purple-800"
            >
              Edit Account
            </Link>

            <Link
              to="/update-password"
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-50"
            >
              Change Password
            </Link>
          </div>
        </section>

        {/* WELCOME BANNER */}

        <section className="mb-8 flex flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-9">
          <div className="max-w-2xl">
            <span className="text-xs font-bold tracking-widest text-purple-200">
              {isInstructor ? "INSTRUCTOR PANEL" : "YOUR LEARNING SPACE"}
            </span>

            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              {isInstructor
                ? "Create. Teach. Inspire."
                : "Keep learning, keep growing."}
            </h2>

            <p className="mt-3 text-sm leading-6 text-purple-100">
              {isInstructor
                ? "Manage your courses and help students learn new skills."
                : "Continue your learning journey and build new skills every day."}
            </p>

            <Link
              to={isInstructor ? "/create-course" : "/courses"}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-purple-700 transition hover:bg-purple-50"
            >
              {isInstructor ? "Create New Course" : "Explore Courses"}
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="hidden rounded-full bg-white/10 p-7 text-white sm:block">
            <GraduationCap size={90} />
          </div>
        </section>

        {/* STATISTICS */}

        <section className="mb-9">
          {statsError && !isInstructor && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={17} className="mr-2 inline" />
              {statsError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                    <Icon size={22} />
                  </div>

                  <p className="text-sm font-medium text-gray-500">
                    {item.label}
                  </p>

                  <h2
                    className={`mt-2 font-extrabold text-gray-900 ${
                      item.value === "Not tracked"
                        ? "text-lg"
                        : "text-3xl"
                    }`}
                  >
                    {item.value}
                  </h2>
                </div>
              );
            })}
          </div>
        </section>

        {/* FREE COURSE VIDEOS */}

        {!isInstructor && (
          <section className="mb-9">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Free Course Videos
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Watch published lessons from free courses without enrolling.
                </p>
              </div>

              <Link
                to="/videos"
                className="flex items-center gap-2 text-sm font-semibold text-purple-700 hover:text-purple-900"
              >
                Video Library
                <ArrowRight size={17} />
              </Link>
            </div>

            {videosLoading ? (
              <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center">
                <Loader2
                  className="mx-auto animate-spin text-purple-700"
                  size={30}
                />

                <p className="mt-3 text-sm text-gray-500">
                  Loading free videos...
                </p>
              </div>
            ) : videosError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle className="mr-2 inline" size={18} />
                {videosError}

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="ml-3 inline-flex items-center gap-1 font-bold underline"
                >
                  <RefreshCw size={14} />
                  Retry
                </button>
              </div>
            ) : freeVideos.length === 0 ? (
              <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center">
                <Video className="mx-auto text-gray-300" size={42} />

                <h3 className="mt-3 font-bold text-gray-800">
                  No free videos available yet
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  Published free-course lessons will appear here.
                </p>

                <Link
                  to="/courses"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white hover:bg-purple-800"
                >
                  Explore Free Courses
                  <ArrowRight size={17} />
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {freeVideos.map((video) => (
                  <div
                    key={video._id}
                    className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="relative flex h-40 items-center justify-center bg-gradient-to-br from-purple-900 to-indigo-900">
                      <button
                        type="button"
                        onClick={() => setSelectedVideo(video)}
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-white transition hover:scale-110 hover:bg-white/30"
                        aria-label={`Watch ${video.title}`}
                      >
                        <PlayCircle size={48} />
                      </button>

                      <span className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2 py-1 text-xs text-white">
                        <Clock size={12} className="mr-1 inline" />
                        {formatDuration(video.duration)}
                      </span>

                      <span className="absolute left-3 top-3 rounded-lg bg-green-500 px-3 py-1 text-xs font-bold text-white">
                        FREE
                      </span>
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wide text-purple-700">
                        {video.courseTitle}
                      </p>

                      <h3 className="mt-2 line-clamp-2 text-lg font-bold text-gray-900">
                        {video.title}
                      </h3>

                      {video.description && (
                        <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                          {video.description}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedVideo(video)}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-purple-800"
                      >
                        <PlayCircle size={18} />
                        Watch Video
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* QUICK ACTIONS */}

        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900">
              {isInstructor ? "Course Management" : "Continue Learning"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {isInstructor
                ? "Manage your teaching activities."
                : "Pick up where you left off."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {isInstructor ? (
              <>
                <Link
                  to="/create-course"
                  className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg"
                >
                  <Plus size={27} className="mb-5 text-purple-700" />

                  <h3 className="text-lg font-bold text-gray-900">
                    Create a Course
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    Publish a new learning experience.
                  </p>

                  <ArrowRight
                    size={19}
                    className="mt-5 text-purple-700 transition group-hover:translate-x-1"
                  />
                </Link>

                <Link
                  to="/my-courses"
                  className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg"
                >
                  <BookOpen size={27} className="mb-5 text-purple-700" />

                  <h3 className="text-lg font-bold text-gray-900">
                    Manage Courses
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    Edit courses and add video lessons.
                  </p>

                  <ArrowRight
                    size={19}
                    className="mt-5 text-purple-700 transition group-hover:translate-x-1"
                  />
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/my-learning"
                  className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg"
                >
                  <PlayCircle size={27} className="mb-5 text-purple-700" />

                  <h3 className="text-lg font-bold text-gray-900">
                    My Learning
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    Continue your enrolled courses.
                  </p>

                  <ArrowRight
                    size={19}
                    className="mt-5 text-purple-700 transition group-hover:translate-x-1"
                  />
                </Link>

                <Link
                  to="/quizzes"
                  className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg"
                >
                  <ClipboardList size={27} className="mb-5 text-purple-700" />

                  <h3 className="text-lg font-bold text-gray-900">
                    Practice Quizzes
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    Test your knowledge and improve.
                  </p>

                  <ArrowRight
                    size={19}
                    className="mt-5 text-purple-700 transition group-hover:translate-x-1"
                  />
                </Link>
              </>
            )}
          </div>
        </section>
      </main>

      {/* VIDEO PLAYER MODAL */}

      {selectedVideo && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setSelectedVideo(null)}
        >
          <div
            className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b p-4">
              <div className="min-w-0 pr-3">
                <h2 className="truncate font-bold text-gray-900">
                  {selectedVideo.title}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {selectedVideo.courseTitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200"
                aria-label="Close video player"
              >
                <X size={21} />
              </button>
            </div>

            <video
              key={selectedVideo._id}
              src={selectedVideo.videoUrl}
              controls
              autoPlay
              playsInline
              onEnded={() => handleVideoCompleted(selectedVideo)}
              className="max-h-[65vh] w-full bg-black"
            >
              Your browser does not support video playback.
            </video>

            <div className="p-5">
              <h3 className="mb-2 font-bold text-gray-900">
                About this lesson
              </h3>

              <p className="text-sm text-gray-500">
                {selectedVideo.description || "No description available."}
              </p>

              {courseProgress && (
                <div className="mt-5 rounded-xl bg-gray-50 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-700">
                      Course Progress
                    </span>

                    <span className="text-sm font-bold text-purple-700">
                      {courseProgress.percentage || 0}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-purple-600 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, courseProgress.percentage || 0)
                        )}%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    {courseProgress.completedCount || 0} of{" "}
                    {courseProgress.totalVideos || 0} lessons completed
                  </p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <div className="min-w-0 flex-1 text-sm">
                  {progressMessage && (
                    <p
                      className={
                        progressMessage.toLowerCase().includes("unable")
                          ? "text-red-600"
                          : "text-green-600"
                      }
                    >
                      {progressMessage}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleVideoCompleted(selectedVideo)}
                  disabled={
                    progressSaving ||
                    completedVideoIds.includes(selectedVideo._id)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {progressSaving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : completedVideoIds.includes(selectedVideo._id) ? (
                    "✓ Completed"
                  ) : (
                    "Mark as Completed"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
