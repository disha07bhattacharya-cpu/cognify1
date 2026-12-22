
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Search,
  FileText,
  Pencil,
  Trash2,
  X,
  Save,
  Loader2,
  ArrowLeft,
  StickyNote,
  AlertCircle,
} from "lucide-react";

import { noteAPI, courseAPI } from "../services/api";

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [courses, setCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    content: "",
    course: "",
  });

  // Load notes and courses
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [notesResult, coursesResult] = await Promise.all([
        noteAPI.getAll(),
        courseAPI.getAll(),
      ]);

      setNotes(notesResult.notes || []);

      setCourses(coursesResult.courses || []);
    } catch (err) {
      setError(err.message || "Unable to load notes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Form input handler
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Open create form
  const openCreateForm = () => {
    setEditingId(null);

    setForm({
      title: "",
      content: "",
      course: "",
    });

    setShowForm(true);
    setError("");
  };

  // Open edit form
  const openEditForm = (note) => {
    setEditingId(note._id);

    setForm({
      title: note.title || "",
      content: note.content || "",
      course:
        typeof note.course === "object"
          ? note.course?._id || ""
          : note.course || "",
    });

    setShowForm(true);
    setError("");
  };

  // Create or update note
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.content.trim() || !form.course) {
      setError("Please complete all required fields.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        course: form.course,
      };

      if (editingId) {
        await noteAPI.update(editingId, payload);
      } else {
        await noteAPI.create(payload);
      }

      setShowForm(false);
      setEditingId(null);

      setForm({
        title: "",
        content: "",
        course: "",
      });

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save note.");
    } finally {
      setSaving(false);
    }
  };

  // Delete note
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await noteAPI.delete(id);

      setNotes((previous) =>
        previous.filter((note) => note._id !== id)
      );
    } catch (err) {
      setError(err.message || "Unable to delete note.");
    }
  };

  // Search notes
  const filteredNotes = notes.filter((note) => {
    const query = search.toLowerCase();

    return (
      note.title?.toLowerCase().includes(query) ||
      note.content?.toLowerCase().includes(query) ||
      note.course?.title?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="min-h-screen bg-[#f6f7fb]">

      {/* Header */}
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
            >
              <ArrowLeft size={20} />
            </Link>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 sm:text-2xl">
                My Notes
              </h1>

              <p className="text-sm text-gray-500">
                Organize your learning notes.
              </p>
            </div>
          </div>

          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-purple-800"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Create Note</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">

        {/* Page intro */}
        <section className="mb-8 rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 p-6 text-white sm:p-8">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-white/15 p-4">
              <StickyNote size={35} />
            </div>

            <div>
              <h2 className="text-2xl font-extrabold">
                Your Learning Journal
              </h2>

              <p className="mt-2 text-sm text-purple-100">
                Save important concepts, explanations and ideas.
              </p>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <div className="rounded-xl bg-white/15 px-4 py-3">
              <p className="text-2xl font-extrabold">
                {notes.length}
              </p>
              <p className="text-xs text-purple-100">Total Notes</p>
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* Search */}
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              All Notes
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Your saved study materials.
            </p>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={19}
            />

            <input
              type="text"
              placeholder="Search your notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
            />
          </div>
        </div>

        {/* Notes loading */}
        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2
              size={35}
              className="animate-spin text-purple-700"
            />
          </div>
        ) : filteredNotes.length === 0 ? (
          /* Empty state */
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-purple-700">
              <FileText size={32} />
            </div>

            <h3 className="text-xl font-bold text-gray-900">
              {search ? "No matching notes" : "No notes yet"}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
              {search
                ? "Try another search term."
                : "Start saving important things you learn from your courses."}
            </p>

            {!search && (
              <button
                onClick={openCreateForm}
                className="mt-6 rounded-xl bg-purple-700 px-6 py-3 text-sm font-bold text-white hover:bg-purple-800"
              >
                Create Your First Note
              </button>
            )}
          </div>
        ) : (
          /* Notes grid */
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredNotes.map((note) => (
              <article
                key={note._id}
                className="group flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="rounded-xl bg-purple-50 p-3 text-purple-700">
                    <FileText size={23} />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditForm(note)}
                      title="Edit note"
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-purple-50 hover:text-purple-700"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      onClick={() => handleDelete(note._id)}
                      title="Delete note"
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-gray-900">
                  {note.title}
                </h3>

                <div className="mt-2 flex items-center gap-2 text-xs font-medium text-purple-700">
                  <BookOpen size={14} />

                  {note.course?.title || "Course"}
                </div>

                <p className="mt-4 line-clamp-5 flex-1 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                  {note.content}
                </p>

                <div className="mt-5 border-t border-gray-100 pt-4 text-xs text-gray-400">
                  Created:{" "}
                  {new Date(note.createdAt).toLocaleDateString()}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">

          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">

            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">
                  {editingId ? "Edit Note" : "Create New Note"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Save your important learning points.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-xl p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={22} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Note Title *
                </label>

                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Example: JavaScript Array Methods"
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Select Course *
                </label>

                <select
                  name="course"
                  value={form.course}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                >
                  <option value="">Choose a course</option>

                  {courses.map((course) => (
                    <option
                      key={course._id}
                      value={course._id}
                    >
                      {course.title}
                    </option>
                  ))}
                </select>

                {courses.length === 0 && (
                  <p className="mt-2 text-xs text-red-500">
                    No courses available. You need a course before creating a note.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Note Content *
                </label>

                <textarea
                  name="content"
                  value={form.content}
                  onChange={handleChange}
                  placeholder="Write your notes here..."
                  required
                  rows={9}
                  className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-6 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                />

                <p className="mt-2 text-right text-xs text-gray-400">
                  {form.content.length} characters
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || courses.length === 0}
                  className="flex items-center justify-center gap-2 rounded-xl bg-purple-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-800 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Note"
                      : "Save Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
