
import { GraduationCap } from "lucide-react";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <GraduationCap size={34} />
        <span>Cognify</span>
      </div>

      <div className="auth-card">
        <h1>{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </div>

      <p className="auth-footer">
        © 2026 Cognify. Learn. Practice. Grow.
      </p>
    </div>
  );
}
