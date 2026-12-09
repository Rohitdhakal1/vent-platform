import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";

export function Navbar() {
  const { org, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    setError("");
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to log out"));
    } finally {
      setLoggingOut(false);
    }
  };

  if (!org) return null;

  const initial = org.name.trim().charAt(0).toUpperCase() || "O";

  const navLinkClass = (path: string) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition ${
      location.pathname === path
        ? "bg-indigo-50 text-indigo-700"
        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
    }`;

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {org.logoUrl ? (
            <img
              src={org.logoUrl}
              alt={`${org.name} logo`}
              className="h-9 w-9 shrink-0 rounded-full border border-gray-200 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
              {initial}
            </div>
          )}
          <span className="truncate text-base font-semibold text-gray-900 sm:text-lg">
            {org.name}
          </span>
        </div>

        <nav className="order-3 flex w-full items-center gap-2 border-t border-gray-100 pt-2 sm:order-2 sm:w-auto sm:border-t-0 sm:pt-0">
          <Link to="/dashboard" className={navLinkClass("/dashboard")}>
            Dashboard
          </Link>
          <Link to="/events" className={navLinkClass("/events")}>
            Events
          </Link>
          <Link to="/events/new" className={navLinkClass("/events/new")}>
            Create Event
          </Link>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="order-2 shrink-0 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 sm:order-3"
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="border-t border-red-200 bg-red-50 px-4 py-2 text-center text-sm text-red-700"
        >
          {error}
        </div>
      )}
    </header>
  );
}
