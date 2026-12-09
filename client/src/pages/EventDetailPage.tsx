import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getEventApi } from "../api/events";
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

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) {
      setError("Event not found");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    getEventApi(id)
      .then(({ event: data }) => {
        if (!cancelled) {
          setEvent(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load event"));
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
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/events"
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            &larr; Back to Events
          </Link>
          {event && (
            <Link
              to={`/events/${event._id}/edit`}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Edit Event
            </Link>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <p className="mt-3 text-sm text-gray-600">Loading event...</p>
          </div>
        ) : error || !event ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-white p-8 text-center"
          >
            <p className="text-sm font-medium text-red-700">
              {error || "Event not found"}
            </p>
            <Link
              to="/events"
              className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Go to Events
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            {event.bannerUrl && (
              <img
                src={event.bannerUrl}
                alt={`${event.name} banner`}
                className="h-52 w-full object-cover sm:h-64"
              />
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  {event.logoUrl && (
                    <img
                      src={event.logoUrl}
                      alt={`${event.name} logo`}
                      className="h-12 w-12 rounded-lg border border-gray-200 object-cover"
                    />
                  )}
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                      {event.name}
                    </h1>
                    {event.category && (
                      <p className="text-sm text-gray-500">{event.category}</p>
                    )}
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    STATUS_BADGE_CLASSES[event.status]
                  }`}
                >
                  {event.status}
                </span>
              </div>

              {event.description && (
                <p className="mt-4 whitespace-pre-line text-sm text-gray-700">
                  {event.description}
                </p>
              )}

              <div className="mt-6 grid gap-4 border-t border-gray-200 pt-6 text-sm sm:grid-cols-2">
                <div>
                  <span className="font-medium text-gray-500">Date & Time</span>
                  <p className="mt-1 text-gray-900">
                    {formatDisplayDate(event.date)} &middot; {event.startTime} –{" "}
                    {event.endTime}
                  </p>
                </div>

                <div>
                  <span className="font-medium text-gray-500">
                    Registration Window
                  </span>
                  <p className="mt-1 text-gray-900">
                    {formatDisplayDate(event.regStart)} –{" "}
                    {formatDisplayDate(event.regEnd)}
                  </p>
                </div>

                <div>
                  <span className="font-medium text-gray-500">
                    Mode & Venue
                  </span>
                  <p className="mt-1 capitalize text-gray-900">
                    {event.mode}
                    {event.venue ? ` — ${event.venue}` : ""}
                  </p>
                </div>

                <div>
                  <span className="font-medium text-gray-500">Capacity</span>
                  <p className="mt-1 text-gray-900">
                    {event.seatsLeft} seats left of {event.maxCapacity}
                  </p>
                </div>

                {(event.organizer?.name ||
                  event.organizer?.email ||
                  event.organizer?.phone) && (
                  <div className="sm:col-span-2">
                    <span className="font-medium text-gray-500">Organizer</span>
                    <p className="mt-1 text-gray-900">
                      {[
                        event.organizer.name,
                        event.organizer.email,
                        event.organizer.phone,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-gray-200 pt-6">
                <h2 className="text-sm font-semibold text-gray-900">
                  Tickets ({event.tickets.length})
                </h2>

                {event.tickets.length === 0 ? (
                  <p className="mt-2 text-sm text-gray-500">
                    No ticket categories configured yet.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {event.tickets.map((ticket) => (
                      <div
                        key={ticket._id}
                        className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm"
                      >
                        <span className="font-medium text-gray-900">
                          {ticket.name}
                        </span>
                        <span className="text-gray-600">
                          {ticket.remaining} / {ticket.quantity} left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
