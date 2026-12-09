import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEventsApi } from "../api/events";
import { Navbar } from "../components/ui/Navbar";
import { EventItem, EventStatus } from "../types/event";
import { formatDisplayDate } from "../utils/date";
import { getErrorMessage } from "../utils/error";

const STATUS_BADGE_CLASSES: Record<EventStatus, string> = {
  draft: "bg-gray-100 text-gray-700",
  published: "bg-green-100 text-green-700",
  closed: "bg-amber-100 text-amber-800",
  cancelled: "bg-red-100 text-red-700",
};

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    listEventsApi()
      .then(({ events: data }) => {
        if (!cancelled) {
          setEvents(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load events"));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Events</h1>
            <p className="mt-1 text-sm text-gray-600">
              Manage your organization&apos;s events
            </p>
          </div>
          <Link
            to="/events/new"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Create Event
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <p className="mt-3 text-sm text-gray-600">Loading events...</p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700"
          >
            {error}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <h2 className="text-lg font-semibold text-gray-900">
              No events yet
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Create your first event to set up tickets and start collecting
              registrations.
            </p>
            <Link
              to="/events/new"
              className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Create Event
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <div
                key={event._id}
                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-gray-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold text-gray-900 line-clamp-2">
                      {event.name}
                    </h2>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        STATUS_BADGE_CLASSES[event.status]
                      }`}
                    >
                      {event.status}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-gray-600">
                    {formatDisplayDate(event.date)}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-3 border-t border-gray-100 pt-4">
                  <Link
                    to={`/events/${event._id}`}
                    className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    View
                  </Link>
                  <Link
                    to={`/events/${event._id}/edit`}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
