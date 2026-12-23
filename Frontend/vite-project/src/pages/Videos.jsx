
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  Video,
  Plus,
  Search,
  Play,
  Edit,
  Trash2,
  X,
  Upload,
  Clock,
  BookOpen,
  Loader2,
  AlertCircle,
  RefreshCw,
  GraduationCap,
  PlayCircle,
  FileVideo,
  ChevronDown,
  CheckCircle,
} from "lucide-react";

import {
  videoAPI,
  courseAPI,
  enrollmentAPI,
  progressAPI,
} from "../services/api";

export default function Videos({ user }) {
  const userRole = String(user?.role || "").toLowerCase();
  const isInstructor = ["instructor", "admin"].includes(userRole);
  const currentUserId = String(user?._id || user?.id || "");

  const [videos, setVideos] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("all");

  const [completedVideoIds, setCompletedVideoIds] = useState(new Set());
  const completedIdsRef = useRef(new Set());
  const completionInFlight = useRef(new Set());

  const [showForm, setShowForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [completionLoading, setCompletionLoading] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    courseId: "",
    order: 1,
    isPublished: false,
    file: null,
  });

  const normalizePublished = (value) =>
    value === true || value === "true";

  // ======================================
  // LOAD COURSES, VIDEOS AND PROGRESS
  // ======================================

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      let availableCourses = [];

      if (isInstructor) {
        const response = await courseAPI.getMine();
        availableCourses = response.courses || [];
      } else {
        const response = await enrollmentAPI.getMyCourses();

        availableCourses = (response.enrollments || [])
          .map((enrollment) => enrollment.course)
          .filter((course) => course && course._id);
      }

      setCourses(availableCourses);

      const videoResponses = await Promise.all(
        availableCourses.map(async (course) => {
          try {
            const response = await videoAPI.getByCourse(course._id);

            const courseVideos = (response.videos || []).map((video) => ({
              ...video,
              isPublished: normalizePublished(video.isPublished),
              course: video.course || course,
            }));

            return isInstructor
              ? courseVideos
              : courseVideos.filter((video) => video.isPublished);
          } catch (err) {
            console.error(
              `Failed to load videos for ${course.title}:`,
              err
            );
            return [];
          }
        })
      );

      setVideos(videoResponses.flat());

      // Load completed video IDs for students.
      if (!isInstructor) {
        const progressResponses = await Promise.all(
          availableCourses.map(async (course) => {
            try {
              const response = await progressAPI.getCourseProgress(course._id);
              return response.progress?.completedVideos || [];
            } catch {
              return [];
            }
          })
        );

        const completedIds = new Set(
          progressResponses.flat().map((item) =>
            String(item?._id || item)
          )
        );

        completedIdsRef.current = completedIds;
        setCompletedVideoIds(completedIds);
      } else {
        completedIdsRef.current = new Set();
        setCompletedVideoIds(new Set());
      }
    } catch (err) {
      console.error("Failed to load videos:", err);
      setError(err.message || "Failed to load videos.");
      setCourses([]);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, [isInstructor]);

  useEffect(() => {
    loadData();
  }, [loadData, user?._id, user?.id]);

  // ======================================
  // MARK VIDEO COMPLETED
  // ======================================

  const handleVideoEnded = async () => {
    if (isInstructor || !selectedVideo) return;

    const videoId = String(selectedVideo._id);
    const courseId = String(
      selectedVideo.course?._id || selectedVideo.course || ""
    );

    if (!videoId || !courseId) return;

    if (
      completedIdsRef.current.has(videoId) ||
      completionInFlight.current.has(videoId)
    ) {
      return;
    }

    completionInFlight.current.add(videoId);
    setCompletionLoading(true);

    try {
      await progressAPI.markVideoCompleted(courseId, videoId);

      const updatedIds = new Set(completedIdsRef.current);
      updatedIds.add(videoId);

      completedIdsRef.current = updatedIds;
      setCompletedVideoIds(updatedIds);
    } catch (err) {
      console.error("Failed to save video progress:", err);
      setError(
        err.message || "Unable to save video progress. Please try again."
      );
    } finally {
      completionInFlight.current.delete(videoId);
      setCompletionLoading(false);
    }
  };

  // ======================================
  // FILTER VIDEOS
  // ======================================

  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      const query = search.toLowerCase();

      const matchesSearch =
        video.title?.toLowerCase().includes(query) ||
        video.description?.toLowerCase().includes(query) ||
        video.course?.title?.toLowerCase().includes(query);

      const courseId = video.course?._id || video.course;

      const matchesCourse =
        selectedCourse === "all" ||
        String(courseId) === selectedCourse;

      return matchesSearch && matchesCourse;
    });
  }, [videos, search, selectedCourse]);

  // ======================================
  // RESET FORM
  // ======================================

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      courseId: "",
      order: 1,
      isPublished: false,
      file: null,
    });

    setEditingVideo(null);
    setShowForm(false);
  };

  // ======================================
  // CREATE FORM
  // ======================================

  const openCreateForm = () => {
    setEditingVideo(null);

    setForm({
      title: "",
      description: "",
      courseId: courses[0]?._id || "",
      order: 1,
      isPublished: false,
      file: null,
    });

    setShowForm(true);
  };

  // ======================================
  // EDIT FORM
  // ======================================

  const openEditForm = (video) => {
    setEditingVideo(video);

    setForm({
      title: video.title || "",
      description: video.description || "",
      courseId: video.course?._id || video.course || "",
      order: video.order || 1,
      isPublished: normalizePublished(video.isPublished),
      file: null,
    });

    setShowForm(true);
  };

  // ======================================
  // UPLOAD / UPDATE VIDEO
  // ======================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim()) {
      alert("Please enter a video title.");
      return;
    }

    if (!editingVideo && !form.courseId) {
      alert("Please select a course.");
      return;
    }

    if (!editingVideo && !form.file) {
      alert("Please select a video file.");
      return;
    }

    if (form.file && !form.file.type.startsWith("video/")) {
      alert("Please select a valid video file.");
      return;
    }

    const parsedOrder = Number(form.order);

    if (!Number.isInteger(parsedOrder) || parsedOrder < 1) {
      alert("Video order must be a positive integer.");
      return;
    }

    const wasEditing = Boolean(editingVideo);
    const videoId = editingVideo?._id;
    const publishValue = Boolean(form.isPublished);

    try {
      setSubmitting(true);

      const formData = new FormData();

      formData.append("title", form.title.trim());
      formData.append("description", form.description);
      formData.append("order", String(parsedOrder));
      formData.append("isPublished", publishValue ? "true" : "false");

      if (form.file) {
        formData.append("video", form.file);
      }

      if (wasEditing) {
        await videoAPI.update(videoId, formData);
      } else {
        await videoAPI.upload(form.courseId, formData);
      }

      resetForm();
      await loadData();

      alert(
        wasEditing
          ? `Video updated successfully. Status: ${
              publishValue ? "Published" : "Draft"
            }`
          : "Video uploaded successfully."
      );
    } catch (err) {
      console.error("Video submission error:", err);
      alert(err.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  // ======================================
  // DELETE VIDEO
  // ======================================

  const handleDelete = async (video) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${video.title}"?`
    );

    if (!confirmed) return;

    try {
      await videoAPI.delete(video._id);

      setVideos((prev) =>
        prev.filter((item) => item._id !== video._id)
      );

      if (selectedVideo?._id === video._id) {
        setSelectedVideo(null);
      }

      alert("Video deleted successfully.");
    } catch (err) {
      console.error("Delete video error:", err);
      alert(err.message || "Failed to delete video.");
    }
  };

  // ======================================
  // VIDEO DURATION
  // ======================================

  const formatDuration = (seconds) => {
    if (!seconds) return "Duration unavailable";

    const totalSeconds = Math.floor(seconds);
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  };

  // ======================================
  // PERMISSIONS
  // ======================================

  const canManage = (video) => {
    if (!isInstructor) return false;
    if (userRole === "admin") return true;

    return (
      String(video.instructor?._id || video.instructor || "") ===
      currentUserId
    );
  };

  // ======================================
  // LOADING
  // ======================================

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-purple-600" size={35} />
        <p className="text-sm text-slate-500">
          Loading your video library...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <div className="max-w-7xl mx-auto px-4 py-7 md:px-8 md:py-10">

        {/* HEADER */}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-9">
          <div>
            <div className="flex items-center gap-2 text-purple-600 text-sm font-semibold mb-2">
              <GraduationCap size={17} />
              LEARNING CENTER
            </div>

            <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
              Video Library
            </h1>

            <p className="text-slate-500 mt-2 text-sm">
              {isInstructor
                ? "Manage your lessons and share knowledge with your students."
                : "Continue learning with your enrolled course lessons."}
            </p>
          </div>

          {isInstructor && (
            <button
              onClick={openCreateForm}
              disabled={courses.length === 0}
              className="inline-flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white px-5 py-3.5 rounded-xl font-semibold"
            >
              <Plus size={19} />
              Upload New Video
            </button>
          )}
        </div>

        {/* STATISTICS */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            {
              label: "Total Videos",
              value: videos.length,
              icon: <Video size={24} />,
              color: "bg-purple-100 text-purple-600",
            },
            {
              label: "Total Courses",
              value: courses.length,
              icon: <BookOpen size={24} />,
              color: "bg-blue-100 text-blue-600",
            },
            {
              label: "Matching Videos",
              value: filteredVideos.length,
              icon: <PlayCircle size={24} />,
              color: "bg-emerald-100 text-emerald-600",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 font-medium">
                    {stat.label}
                  </p>
                  <h2 className="text-3xl font-bold text-slate-900 mt-2">
                    {stat.value}
                  </h2>
                </div>

                <div
                  className={`h-12 w-12 rounded-xl flex items-center justify-center ${stat.color}`}
                >
                  {stat.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ERROR */}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-red-700 text-sm">
              <AlertCircle size={19} />
              {error}
            </div>

            <button onClick={loadData} className="p-2 text-red-700">
              <RefreshCw size={18} />
            </button>
          </div>
        )}

        {/* SEARCH */}

        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-7 shadow-sm">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                size={19}
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search videos..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="relative md:w-64">
              <BookOpen
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={18}
              />

              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-10 py-3.5 text-sm"
              >
                <option value="all">All Courses</option>

                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.title}
                  </option>
                ))}
              </select>

              <ChevronDown
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={17}
              />
            </div>
          </div>
        </div>

        {/* VIDEO GRID */}

        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            {selectedCourse === "all" ? "All Lessons" : "Course Lessons"}
          </h2>

          <p className="text-sm text-slate-500">
            {filteredVideos.length} videos
          </p>
        </div>

        {filteredVideos.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl py-16 px-5 text-center">
            <FileVideo
              size={38}
              className="mx-auto text-purple-400 mb-5"
            />

            <h3 className="text-xl font-bold text-slate-800">
              No videos found
            </h3>

            <p className="text-slate-500 text-sm mt-2">
              {isInstructor
                ? "You haven't uploaded any videos yet."
                : courses.length === 0
                  ? "You haven't enrolled in any courses yet."
                  : "No published lessons are available in your enrolled courses yet."}
            </p>

            {isInstructor && courses.length > 0 && (
              <button
                onClick={openCreateForm}
                className="mt-6 bg-purple-600 text-white px-5 py-3 rounded-xl"
              >
                <Plus size={18} className="inline mr-2" />
                Upload First Video
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVideos.map((video) => {
              const isCompleted = completedVideoIds.has(String(video._id));

              return (
                <div
                  key={video._id}
                  className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl transition"
                >
                  <div className="relative aspect-video bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center">
                    <Play size={35} className="text-white fill-white" />

                    <span className="absolute bottom-3 right-3 bg-black/70 text-white text-xs px-2.5 py-1 rounded-lg">
                      <Clock size={12} className="inline mr-1" />
                      {formatDuration(video.duration)}
                    </span>

                    <span className="absolute top-3 left-3 bg-white/15 text-white text-xs px-3 py-1.5 rounded-lg">
                      Lesson {video.order}
                    </span>
                  </div>

                  <div className="p-5">
                    <p className="text-xs text-purple-700 font-semibold mb-3">
                      {video.course?.title || "Course"}
                    </p>

                    <h3 className="font-bold text-slate-900 text-lg">
                      {video.title}
                    </h3>

                    {isInstructor ? (
                      <span
                        className={`inline-flex mt-2 rounded-full px-3 py-1 text-xs font-semibold ${
                          video.isPublished
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {video.isPublished ? "Published" : "Draft"}
                      </span>
                    ) : isCompleted ? (
                      <span className="inline-flex mt-2 items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                        <CheckCircle size={13} />
                        Completed
                      </span>
                    ) : null}

                    <p className="text-sm text-slate-500 mt-2 line-clamp-2">
                      {video.description || "No description available."}
                    </p>

                    <div className="flex items-center justify-between border-t border-slate-100 mt-5 pt-4">
                      <button
                        onClick={() => setSelectedVideo(video)}
                        className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
                      >
                        <Play size={15} />
                        {isCompleted ? "Watch Again" : "Watch Video"}
                      </button>

                      {canManage(video) && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditForm(video)}
                            title="Edit video"
                            className="h-10 w-10 flex items-center justify-center rounded-xl bg-blue-50 text-blue-600"
                          >
                            <Edit size={17} />
                          </button>

                          <button
                            onClick={() => handleDelete(video)}
                            title="Delete video"
                            className="h-10 w-10 flex items-center justify-center rounded-xl bg-red-50 text-red-600"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UPLOAD / EDIT MODAL */}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6 border-b flex items-center justify-between">
              <div>
                <p className="text-xs text-purple-600 font-bold">
                  VIDEO MANAGEMENT
                </p>

                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  {editingVideo ? "Edit Video" : "Upload New Video"}
                </h2>
              </div>

              <button
                onClick={resetForm}
                disabled={submitting}
                className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Video Title
                </label>

                <input
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  placeholder="e.g. Introduction to Python"
                  className="w-full border rounded-xl px-4 py-3"
                />
              </div>

              {!editingVideo && (
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Select Course
                  </label>

                  <select
                    required
                    value={form.courseId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        courseId: e.target.value,
                      }))
                    }
                    className="w-full border rounded-xl px-4 py-3"
                  >
                    <option value="">Choose a course</option>

                    {courses.map((course) => (
                      <option key={course._id} value={course._id}>
                        {course.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Description
                </label>

                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="What will students learn?"
                  className="w-full border rounded-xl px-4 py-3 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Lesson Order
                </label>

                <input
                  type="number"
                  min="1"
                  required
                  value={form.order}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      order: e.target.value,
                    }))
                  }
                  className="w-full border rounded-xl px-4 py-3"
                />
              </div>

              <div className="border border-slate-200 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-800">
                      Publish Video
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      {form.isPublished
                        ? "Published — eligible students can watch this video."
                        : "Draft — students cannot see this video."}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.isPublished}
                    disabled={submitting}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        isPublished: !prev.isPublished,
                      }))
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      form.isPublished ? "bg-green-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        form.isPublished ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <p className="mt-3 text-xs font-semibold">
                  Status:{" "}
                  <span
                    className={
                      form.isPublished ? "text-green-600" : "text-amber-600"
                    }
                  >
                    {form.isPublished ? "PUBLISHED" : "DRAFT"}
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  {editingVideo ? "Replace Video (Optional)" : "Video File"}
                </label>

                <label className="border-2 border-dashed border-purple-200 bg-purple-50 rounded-2xl p-7 flex flex-col items-center cursor-pointer">
                  <Upload size={25} className="text-purple-600 mb-3" />

                  <span className="text-sm font-semibold text-slate-700 text-center">
                    {form.file
                      ? form.file.name
                      : "Click to choose a video file"}
                  </span>

                  <input
                    type="file"
                    accept="video/*"
                    required={!editingVideo}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        file: e.target.files?.[0] || null,
                      }))
                    }
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={submitting}
                  className="flex-1 border rounded-xl py-3 font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white rounded-xl py-3 font-semibold flex justify-center items-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="animate-spin" size={19} />
                  ) : (
                    <Upload size={18} />
                  )}

                  {submitting
                    ? "Saving..."
                    : editingVideo
                      ? "Update Video"
                      : "Upload Video"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIDEO PLAYER */}

      {selectedVideo && (
        <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
          <div className="bg-white rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b">
              <div className="min-w-0 pr-3">
                <h2 className="font-bold text-slate-900 truncate">
                  {selectedVideo.title}
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  {selectedVideo.course?.title || "Course lesson"}
                </p>
              </div>

              <button
                onClick={() => setSelectedVideo(null)}
                className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center"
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
              onEnded={handleVideoEnded}
              className="w-full max-h-[65vh] bg-black"
            />

            <div className="p-5">
              <p className="text-sm font-semibold text-slate-800 mb-2">
                About this lesson
              </p>

              <p className="text-sm text-slate-500">
                {selectedVideo.description || "No description available."}
              </p>

              {!isInstructor && (
                <div className="mt-4">
                  {completedVideoIds.has(String(selectedVideo._id)) ? (
                    <p className="flex items-center gap-2 text-sm font-semibold text-green-700">
                      <CheckCircle size={18} />
                      Video completed!
                    </p>
                  ) : completionLoading ? (
                    <p className="flex items-center gap-2 text-sm text-purple-700">
                      <Loader2 size={17} className="animate-spin" />
                      Saving your progress...
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500">
                      This lesson will be marked completed when the video ends.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
