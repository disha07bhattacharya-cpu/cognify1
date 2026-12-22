
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { LogOut, Loader2 } from "lucide-react";

export default function LogoutButton({ onLogout }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");
    setLoading(true);

    try {
      await api("/api/auth/logout", {
        method: "POST",
      });

      onLogout();
      navigate("/login");
    } catch (err) {
      setError(err.message || "Logout failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleLogout}
        disabled={loading}
        className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
      >
        {loading ? (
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

      {error && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}
