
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
import { Loader2 } from "lucide-react";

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
      } catch (error) {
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
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f6f7fb]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100">
          <Loader2
            size={32}
            className="animate-spin text-purple-700"
          />
        </div>

        <h2 className="text-xl font-extrabold text-gray-900">
          Cognify
        </h2>

        <p className="text-sm text-gray-500">
          Loading your learning experience...
        </p>
      </div>
    );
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

      {/* Dashboard */}

      <Route
        path="/dashboard"
        element={
          user ? (
            <Dashboard
              user={user}
              onLogin={handleLogin}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Profile */}

      <Route
        path="/profile"
        element={
          user ? (
            <Profile
              user={user}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Account Routes */}

      <Route
        path="/update-account"
        element={
          user ? (
            <UpdateAccount
              user={user}
              onLogin={handleLogin}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="/update-password"
        element={
          user ? (
            <UpdatePassword />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Course Routes */}

      <Route
        path="/courses"
        element={
          user ? (
            <Courses />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="/courses/:courseId"
        element={
          user ? (
            <CourseDetails />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Student Enrollment Routes */}

      <Route
        path="/my-courses"
        element={
          user && isStudent ? (
            <MyCourses />
          ) : (
            <Navigate
              to={user ? "/dashboard" : "/login"}
              replace
            />
          )
        }
      />

      {/* Video Routes */}

      <Route
        path="/videos"
        element={
          user ? (
            <Videos user={user} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Instructor/Admin Routes */}

      <Route
        path="/create-course"
        element={
          user && isInstructor ? (
            <CreateCourse />
          ) : (
            <Navigate
              to={user ? "/dashboard" : "/login"}
              replace
            />
          )
        }
      />

      <Route
        path="/instructor-dashboard"
        element={
          user && isInstructor ? (
            <InstructorDashboard user={user} />
          ) : (
            <Navigate
              to={user ? "/dashboard" : "/login"}
              replace
            />
          )
        }
      />

      {/* Notes */}

      <Route
        path="/notes"
        element={
          user ? (
            <Notes />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Quizzes */}

      <Route
        path="/quizzes"
        element={
          user ? (
            <Quizzes user={user} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Default Route */}

      <Route
        path="/"
        element={
          <Navigate
            to={user ? "/dashboard" : "/login"}
            replace
          />
        }
      />

      {/* Not Found */}

      <Route
        path="*"
        element={
          <Navigate
            to={user ? "/dashboard" : "/login"}
            replace
          />
        }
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
