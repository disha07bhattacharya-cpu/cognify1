import { useEffect, useState, useCallback } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";

import Courses from "./pages/Courses";
import CourseDetails from "./pages/CourseDetails";
import CreateCourse from "./pages/CreateCourse";
import MyCourses from "./pages/MyCourses";

import UpdateAccount from "./pages/UpdateAccount";
import UpdatePassword from "./pages/UpdatePassword";
import Notes from "./pages/Notes";
import Quizzes from "./pages/Quizzes";
import Videos from "./pages/Videos";
import InstructorDashboard from "./pages/InstructorDashboard";

import { authAPI } from "./services/api";
import { Sparkles } from "lucide-react";

function SplashScreen() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#f6f7fb] px-6">
      {/* Ambient backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-purple-400/15 blur-3xl"
      />

      <div className="relative flex flex-col items-center text-center">
        <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-700 to-indigo-600 text-white shadow-lg shadow-purple-700/25">
          <Sparkles size={28} />
          <span
            aria-hidden="true"
            className="absolute -inset-1.5 animate-ping rounded-3xl border border-purple-500/30 [animation-duration:2.2s]"
          />
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Cognify
        </h1>

        <p className="mt-1.5 text-sm font-medium text-slate-500">
          Preparing your workspace...
        </p>

        {/* Subtle progress bar */}
        <div className="mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-purple-100">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-purple-600 to-indigo-600" />
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ user, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function RoleRoute({ user, allowed, fallback = "/dashboard", children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowed) {
    return <Navigate to={fallback} replace />;
  }
  return children;
}

function AuthApp() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const handleLogin = useCallback((userData) => {
    setUser(userData);
  }, []);

  const handleLogout = useCallback(() => {
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    const checkAuth = async () => {
      try {
        const result = await authAPI.getProfile();
        if (active) {
          setUser(result.user || result);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };

    checkAuth();

    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return <SplashScreen />;
  }

  const userRole = String(user?.role || "").toLowerCase();
  const isInstructor = ["instructor", "admin"].includes(userRole);
  const isStudent = userRole === "student";

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Login onLogin={handleLogin} />
          )
        }
      />
      <Route
        path="/register"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Register onLogin={handleLogin} />
          )
        }
      />

      {/* Core Authenticated Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute user={user}>
            <Dashboard
              user={user}
              onLogin={handleLogin}
              onLogout={handleLogout}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute user={user}>
            <Profile user={user} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/update-account"
        element={
          <ProtectedRoute user={user}>
            <UpdateAccount user={user} onLogin={handleLogin} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/update-password"
        element={
          <ProtectedRoute user={user}>
            <UpdatePassword />
          </ProtectedRoute>
        }
      />

      {/* Course & Learning Routes */}
      <Route
        path="/courses"
        element={
          <ProtectedRoute user={user}>
            <Courses />
          </ProtectedRoute>
        }
      />
      <Route
        path="/courses/:courseId"
        element={
          <ProtectedRoute user={user}>
            <CourseDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/videos"
        element={
          <ProtectedRoute user={user}>
            <Videos user={user} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notes"
        element={
          <ProtectedRoute user={user}>
            <Notes />
          </ProtectedRoute>
        }
      />
      <Route
        path="/quizzes"
        element={
          <ProtectedRoute user={user}>
            <Quizzes user={user} />
          </ProtectedRoute>
        }
      />

      {/* Student Routes */}
      <Route
        path="/my-courses"
        element={
          <RoleRoute user={user} allowed={isStudent}>
            <MyCourses />
          </RoleRoute>
        }
      />

      {/* Instructor / Admin Routes */}
      <Route
        path="/create-course"
        element={
          <RoleRoute user={user} allowed={isInstructor}>
            <CreateCourse />
          </RoleRoute>
        }
      />
      <Route
        path="/instructor-dashboard"
        element={
          <RoleRoute user={user} allowed={isInstructor}>
            <InstructorDashboard user={user} />
          </RoleRoute>
        }
      />

      {/* Fallbacks */}
      <Route
        path="/"
        element={<Navigate to={user ? "/dashboard" : "/login"} replace />}
      />
      <Route
        path="*"
        element={<Navigate to={user ? "/dashboard" : "/login"} replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthApp />
    </BrowserRouter>
  );
}