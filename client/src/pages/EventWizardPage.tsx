import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createEventApi,
  getEventApi,
  updateEventApi,
  updateEventTicketsApi,
} from "../api/events";
import { Navbar } from "../components/ui/Navbar";
import { EventFormValues, EventMode, TicketFormRow } from "../types/event";
import { formatLocalDateInput } from "../utils/date";
import { getErrorMessage } from "../utils/error";

const STEPS = [
  "Basics",
  "Date & Time",
  "Organizer & Media",
  "Tickets & Capacity",
];

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface StepErrors {
  name?: string;
  description?: string;
  category?: string;
  mode?: string;
  venue?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  regStart?: string;
  regEnd?: string;
  organizerName?: string;
  organizerEmail?: string;
  organizerPhone?: string;
  banner?: string;
  logo?: string;
  maxCapacity?: string;
  ticketsTotal?: string;
  ticketRows?: Record<number, { name?: string; quantity?: string }>;
}

const INITIAL_VALUES: EventFormValues = {
  name: "",
  description: "",
  category: "",
  mode: "offline",
  venue: "",
  date: "",
  startTime: "10:00",
  endTime: "17:00",
  regStart: "",
  regEnd: "",
  organizer: {
    name: "",
    email: "",
    phone: "",
  },
  banner: null,
  logo: null,
  maxCapacity: 100,
  tickets: [{ name: "", quantity: 50 }],
};

export function EventWizardPage() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [values, setValues] = useState<EventFormValues>(INITIAL_VALUES);
  const [existingBannerUrl, setExistingBannerUrl] = useState("");
  const [existingLogoUrl, setExistingLogoUrl] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [logoPreview, setLogoPreview] = useState("");

  const [loadingEvent, setLoadingEvent] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState<StepErrors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Prefill form in edit mode
  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    setLoadingEvent(true);
    setLoadError("");

    getEventApi(id)
      .then(({ event }) => {
        if (cancelled) return;
        setValues({
          name: event.name || "",
          description: event.description || "",
          category: event.category || "",
          mode: event.mode || "offline",
          venue: event.venue || "",
          date: formatLocalDateInput(event.date),
          startTime: event.startTime || "",
          endTime: event.endTime || "",
          regStart: formatLocalDateInput(event.regStart),
          regEnd: formatLocalDateInput(event.regEnd),
          organizer: {
            name: event.organizer?.name || "",
            email: event.organizer?.email || "",
            phone: event.organizer?.phone || "",
          },
          banner: null,
          logo: null,
          maxCapacity: event.maxCapacity || 1,
          tickets: event.tickets.map((t) => ({
            _id: t._id,
            name: t.name,
            quantity: t.quantity,
            sold: t.sold,
          })),
        });
        setExistingBannerUrl(event.bannerUrl || "");
        setExistingLogoUrl(event.logoUrl || "");
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(getErrorMessage(err, "Failed to load event details"));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingEvent(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Create and clean up local object URLs for selected banner/logo files
  useEffect(() => {
    if (!values.banner) {
      setBannerPreview("");
      return;
    }
    const url = URL.createObjectURL(values.banner);
    setBannerPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [values.banner]);

  useEffect(() => {
    if (!values.logo) {
      setLogoPreview("");
      return;
    }
    const url = URL.createObjectURL(values.logo);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [values.logo]);

  const handleImageChange = (
    field: "banner" | "logo",
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0] || null;
    setServerError("");

    if (!file) {
      setValues((prev) => ({ ...prev, [field]: null }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setValues((prev) => ({ ...prev, [field]: null }));
      setErrors((prev) => ({
        ...prev,
        [field]: "Image must be JPG, PNG, WebP, or GIF",
      }));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setValues((prev) => ({ ...prev, [field]: null }));
      setErrors((prev) => ({
        ...prev,
        [field]: "Image must be smaller than 5MB",
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setValues((prev) => ({ ...prev, [field]: file }));
  };

  const addTicketRow = () => {
    setValues((prev) => ({
      ...prev,
      tickets: [...prev.tickets, { name: "", quantity: 1 }],
    }));
  };

  const removeTicketRow = (index: number) => {
    setValues((prev) => ({
      ...prev,
      tickets: prev.tickets.filter((_, i) => i !== index),
    }));
    setErrors((prev) => ({ ...prev, ticketRows: undefined, ticketsTotal: undefined }));
  };

  const updateTicketRow = (
    index: number,
    patch: Partial<TicketFormRow>
  ) => {
    setValues((prev) => ({
      ...prev,
      tickets: prev.tickets.map((row, i) =>
        i === index ? { ...row, ...patch } : row
      ),
    }));
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: StepErrors = {};

    if (targetStep === 1) {
      const trimmedName = values.name.trim();
      if (trimmedName.length < 2) {
        nextErrors.name = "Event name must be at least 2 characters";
      } else if (trimmedName.length > 150) {
        nextErrors.name = "Event name cannot exceed 150 characters";
      }

      if (values.description.trim().length > 5000) {
        nextErrors.description = "Description cannot exceed 5000 characters";
      }
      if (values.category.trim().length > 100) {
        nextErrors.category = "Category cannot exceed 100 characters";
      }
      if (values.mode !== "online" && values.mode !== "offline") {
        nextErrors.mode = "Please select online or offline";
      }
      if (values.venue.trim().length > 300) {
        nextErrors.venue = "Venue cannot exceed 300 characters";
      }
    }

    if (targetStep === 2) {
      if (!values.date) {
        nextErrors.date = "Event date is required";
      }
      if (!TIME_REGEX.test(values.startTime)) {
        nextErrors.startTime = "Start time must be in HH:MM format";
      }
      if (!TIME_REGEX.test(values.endTime)) {
        nextErrors.endTime = "End time must be in HH:MM format";
      } else if (
        TIME_REGEX.test(values.startTime) &&
        values.endTime <= values.startTime
      ) {
        nextErrors.endTime = "End time must be after start time";
      }

      if (!values.regStart) {
        nextErrors.regStart = "Registration start date is required";
      }
      if (!values.regEnd) {
        nextErrors.regEnd = "Registration end date is required";
      } else {
        if (
          values.regStart &&
          new Date(values.regEnd).getTime() <= new Date(values.regStart).getTime()
        ) {
          nextErrors.regEnd =
            "Registration end must be after registration start";
        } else if (
          values.date &&
          new Date(values.regEnd).getTime() > new Date(values.date).getTime()
        ) {
          nextErrors.regEnd =
            "Registration end cannot be after the event date";
        }
      }
    }

    if (targetStep === 3) {
      if (values.organizer.name.trim().length > 100) {
        nextErrors.organizerName =
          "Organizer name cannot exceed 100 characters";
      }
      if (
        values.organizer.email.trim() &&
        !EMAIL_REGEX.test(values.organizer.email.trim())
      ) {
        nextErrors.organizerEmail = "Organizer email must be valid";
      }
      if (
        values.organizer.phone.trim() &&
        !PHONE_REGEX.test(values.organizer.phone.trim())
      ) {
        nextErrors.organizerPhone =
          "Organizer phone must be a 10-digit number";
      }
      if (errors.banner) nextErrors.banner = errors.banner;
      if (errors.logo) nextErrors.logo = errors.logo;
    }

    if (targetStep === 4) {
      const cap = Number(values.maxCapacity);
      const totalSold = values.tickets.reduce(
        (sum, t) => sum + (t.sold ?? 0),
        0
      );

      if (!Number.isInteger(cap) || cap < 1) {
        nextErrors.maxCapacity = "Max capacity must be at least 1";
      } else if (isEditMode && cap < totalSold) {
        nextErrors.maxCapacity = `Max capacity cannot be lower than total sold (${totalSold})`;
      }

      const rowErrors: Record<number, { name?: string; quantity?: string }> =
        {};
      let totalTicketQuantity = 0;

      values.tickets.forEach((ticket, index) => {
        const rowErr: { name?: string; quantity?: string } = {};
        const trimmedName = ticket.name.trim();
        const qty = Number(ticket.quantity);
        const sold = ticket.sold ?? 0;

        if (!trimmedName) {
          rowErr.name = "Ticket name is required";
        } else if (trimmedName.length > 100) {
          rowErr.name = "Ticket name cannot exceed 100 characters";
        }

        if (!Number.isInteger(qty) || qty < 1) {
          rowErr.quantity = "Quantity must be at least 1";
        } else if (qty < sold) {
          rowErr.quantity = `Cannot be less than sold (${sold})`;
        } else {
          totalTicketQuantity += qty;
        }

        if (rowErr.name || rowErr.quantity) {
          rowErrors[index] = rowErr;
        }
      });

      if (Object.keys(rowErrors).length > 0) {
        nextErrors.ticketRows = rowErrors;
      }

      if (
        Number.isInteger(cap) &&
        cap >= 1 &&
        totalTicketQuantity > cap
      ) {
        nextErrors.ticketsTotal = `Total ticket quantity (${totalTicketQuantity}) cannot exceed max capacity (${cap})`;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    setServerError("");
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(prev + 1, STEPS.length));
  };

  const handleBack = () => {
    setServerError("");
    setErrors({});
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError("");

    if (!validateStep(4)) return;

    setSubmitting(true);
    try {
      if (!isEditMode) {
        const { event } = await createEventApi(values);
        navigate(`/events/${event._id}`, { replace: true });
        return;
      }

      // Edit mode: 1) Update event details, then 2) Update tickets
      const { event: updatedEvent } = await updateEventApi(id!, values);
      setExistingBannerUrl(updatedEvent.bannerUrl || "");
      setExistingLogoUrl(updatedEvent.logoUrl || "");
      setValues((prev) => ({ ...prev, banner: null, logo: null }));

      try {
        await updateEventTicketsApi(id!, values.tickets);
      } catch (ticketErr) {
        setServerError(
          `Event details saved, but tickets update failed: ${getErrorMessage(
            ticketErr,
            "Failed to update tickets"
          )}`
        );
        return;
      }

      navigate(`/events/${id}`, { replace: true });
    } catch (err) {
      setServerError(
        getErrorMessage(
          err,
          isEditMode ? "Failed to update event" : "Failed to create event"
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalTicketQuantity = values.tickets.reduce(
    (sum, t) => sum + (Number.isFinite(Number(t.quantity)) ? Number(t.quantity) : 0),
    0
  );

  const displayedBanner = bannerPreview || existingBannerUrl;
  const displayedLogo = logoPreview || existingLogoUrl;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isEditMode ? "Edit Event" : "Create New Event"}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Step {step} of {STEPS.length}: {STEPS[step - 1]}
            </p>
          </div>
          <Link
            to={isEditMode ? `/events/${id}` : "/events"}
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            Cancel
          </Link>
        </div>

        {loadingEvent ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <p className="mt-3 text-sm text-gray-600">Loading event...</p>
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-red-700">{loadError}</p>
            <Link
              to="/events"
              className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Back to Events
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
            {/* Progress Bar */}
            <div className="mb-8">
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${(step / STEPS.length) * 100}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {STEPS.map((label, idx) => {
                  const stepNumber = idx + 1;
                  const isActive = stepNumber === step;
                  const isCompleted = stepNumber < step;

                  return (
                    <div key={label} className="text-center">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isActive
                            ? "bg-indigo-600 text-white"
                            : isCompleted
                              ? "bg-indigo-100 text-indigo-700"
                              : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {stepNumber}
                      </span>
                      <p
                        className={`mt-1 hidden text-xs sm:block ${
                          isActive
                            ? "font-semibold text-indigo-600"
                            : "text-gray-500"
                        }`}
                      >
                        {label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Step 1: Basics */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="event-name"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Event Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="event-name"
                      type="text"
                      value={values.name}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, name: e.target.value }))
                      }
                      placeholder="Tech Summit 2026"
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="event-description"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Description{" "}
                      <span className="text-gray-400">(optional)</span>
                    </label>
                    <textarea
                      id="event-description"
                      rows={4}
                      value={values.description}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Share what your event is about..."
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    {errors.description && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.description}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="event-category"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Category{" "}
                        <span className="text-gray-400">(optional)</span>
                      </label>
                      <input
                        id="event-category"
                        type="text"
                        value={values.category}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            category: e.target.value,
                          }))
                        }
                        placeholder="Technology, Workshop, Music..."
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      {errors.category && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.category}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="event-mode"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Mode <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="event-mode"
                        value={values.mode}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            mode: e.target.value as EventMode,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="offline">Offline (In-person)</option>
                        <option value="online">Online (Virtual)</option>
                      </select>
                      {errors.mode && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.mode}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="event-venue"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Venue{" "}
                      <span className="text-gray-400">(optional)</span>
                    </label>
                    <input
                      id="event-venue"
                      type="text"
                      value={values.venue}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          venue: e.target.value,
                        }))
                      }
                      placeholder={
                        values.mode === "online"
                          ? "Zoom / Google Meet / Stream link"
                          : "Convention Center, Bengaluru"
                      }
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    {errors.venue && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.venue}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Date & Time */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="event-date"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Event Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="event-date"
                      type="date"
                      value={values.date}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, date: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    {errors.date && (
                      <p className="mt-1 text-xs text-red-600">{errors.date}</p>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="start-time"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Start Time <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="start-time"
                        type="time"
                        value={values.startTime}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            startTime: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      {errors.startTime && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.startTime}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="end-time"
                        className="block text-sm font-medium text-gray-700"
                      >
                        End Time <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="end-time"
                        type="time"
                        value={values.endTime}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            endTime: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      {errors.endTime && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.endTime}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-start"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Registration Opens{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="reg-start"
                        type="date"
                        value={values.regStart}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            regStart: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      {errors.regStart && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.regStart}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-end"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Registration Closes{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="reg-end"
                        type="date"
                        value={values.regEnd}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            regEnd: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      {errors.regEnd && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.regEnd}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Organizer & Media */}
              {step === 3 && (
                <div className="space-y-5">
                  <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-gray-900">
                      Organizer Contact{" "}
                      <span className="font-normal text-gray-400">
                        (optional)
                      </span>
                    </h2>

                    <div>
                      <label
                        htmlFor="organizer-name"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Organizer Name
                      </label>
                      <input
                        id="organizer-name"
                        type="text"
                        value={values.organizer.name}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            organizer: {
                              ...prev.organizer,
                              name: e.target.value,
                            },
                          }))
                        }
                        placeholder="Jane Doe"
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      {errors.organizerName && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.organizerName}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="organizer-email"
                          className="block text-sm font-medium text-gray-700"
                        >
                          Organizer Email
                        </label>
                        <input
                          id="organizer-email"
                          type="email"
                          value={values.organizer.email}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              organizer: {
                                ...prev.organizer,
                                email: e.target.value,
                              },
                            }))
                          }
                          placeholder="organizer@example.com"
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        {errors.organizerEmail && (
                          <p className="mt-1 text-xs text-red-600">
                            {errors.organizerEmail}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="organizer-phone"
                          className="block text-sm font-medium text-gray-700"
                        >
                          Organizer Phone (10 digits)
                        </label>
                        <input
                          id="organizer-phone"
                          type="tel"
                          inputMode="numeric"
                          value={values.organizer.phone}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              organizer: {
                                ...prev.organizer,
                                phone: e.target.value,
                              },
                            }))
                          }
                          placeholder="9876543210"
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        {errors.organizerPhone && (
                          <p className="mt-1 text-xs text-red-600">
                            {errors.organizerPhone}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-5 space-y-4">
                    <h2 className="text-sm font-semibold text-gray-900">
                      Event Media{" "}
                      <span className="font-normal text-gray-400">
                        (optional, max 5MB)
                      </span>
                    </h2>

                    <div>
                      <label
                        htmlFor="event-banner"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Banner Image
                      </label>
                      <input
                        id="event-banner"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={(e) => handleImageChange("banner", e)}
                        className="mt-1 block w-full text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                      />
                      {errors.banner && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.banner}
                        </p>
                      )}
                      {displayedBanner && (
                        <div className="mt-3 space-y-2">
                          <img
                            src={displayedBanner}
                            alt="Event banner preview"
                            className="h-40 w-full rounded-lg border border-gray-200 object-cover"
                          />
                          {values.banner && (
                            <button
                              type="button"
                              onClick={() =>
                                setValues((prev) => ({ ...prev, banner: null }))
                              }
                              className="text-xs font-medium text-gray-600 underline hover:text-gray-900"
                            >
                              Remove selected banner
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="event-logo"
                        className="block text-sm font-medium text-gray-700"
                      >
                        Event Logo
                      </label>
                      <input
                        id="event-logo"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={(e) => handleImageChange("logo", e)}
                        className="mt-1 block w-full text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                      />
                      {errors.logo && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.logo}
                        </p>
                      )}
                      {displayedLogo && (
                        <div className="mt-3 flex items-center gap-3">
                          <img
                            src={displayedLogo}
                            alt="Event logo preview"
                            className="h-14 w-14 rounded-lg border border-gray-200 object-cover"
                          />
                          {values.logo && (
                            <button
                              type="button"
                              onClick={() =>
                                setValues((prev) => ({ ...prev, logo: null }))
                              }
                              className="text-xs font-medium text-gray-600 underline hover:text-gray-900"
                            >
                              Remove selected logo
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Tickets & Capacity */}
              {step === 4 && (
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="max-capacity"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Max Event Capacity <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="max-capacity"
                      type="number"
                      min={1}
                      value={values.maxCapacity}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          maxCapacity: Number(e.target.value),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:max-w-xs"
                    />
                    {errors.maxCapacity && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.maxCapacity}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-gray-200 pt-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-gray-900">
                          Ticket Categories
                        </h2>
                        <p className="text-xs text-gray-500">
                          Allocated: {totalTicketQuantity} /{" "}
                          {Number.isFinite(Number(values.maxCapacity))
                            ? values.maxCapacity
                            : 0}{" "}
                          seats
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addTicketRow}
                        className="rounded-lg border border-indigo-600 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                      >
                        + Add Ticket
                      </button>
                    </div>

                    {values.tickets.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
                        No ticket categories added yet. Click &quot;+ Add
                        Ticket&quot; to add one.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {values.tickets.map((ticket, index) => {
                          const rowErr = errors.ticketRows?.[index];
                          const sold = ticket.sold ?? 0;

                          return (
                            <div
                              key={ticket._id ?? `new-${index}`}
                              className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                            >
                              <div className="grid gap-3 sm:grid-cols-12 sm:items-start">
                                <div className="sm:col-span-6">
                                  <label
                                    htmlFor={`ticket-name-${index}`}
                                    className="block text-xs font-medium text-gray-700"
                                  >
                                    Ticket Name
                                  </label>
                                  <input
                                    id={`ticket-name-${index}`}
                                    type="text"
                                    value={ticket.name}
                                    onChange={(e) =>
                                      updateTicketRow(index, {
                                        name: e.target.value,
                                      })
                                    }
                                    placeholder="General Admission, VIP..."
                                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  />
                                  {rowErr?.name && (
                                    <p className="mt-1 text-xs text-red-600">
                                      {rowErr.name}
                                    </p>
                                  )}
                                </div>

                                <div className="sm:col-span-4">
                                  <label
                                    htmlFor={`ticket-qty-${index}`}
                                    className="block text-xs font-medium text-gray-700"
                                  >
                                    Quantity{" "}
                                    {sold > 0 && (
                                      <span className="text-gray-500">
                                        ({sold} sold)
                                      </span>
                                    )}
                                  </label>
                                  <input
                                    id={`ticket-qty-${index}`}
                                    type="number"
                                    min={Math.max(1, sold)}
                                    value={ticket.quantity}
                                    onChange={(e) =>
                                      updateTicketRow(index, {
                                        quantity: Number(e.target.value),
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  />
                                  {rowErr?.quantity && (
                                    <p className="mt-1 text-xs text-red-600">
                                      {rowErr.quantity}
                                    </p>
                                  )}
                                </div>

                                <div className="flex sm:col-span-2 sm:justify-end sm:pt-6">
                                  <button
                                    type="button"
                                    onClick={() => removeTicketRow(index)}
                                    disabled={sold > 0}
                                    title={
                                      sold > 0
                                        ? "Cannot remove a ticket with existing sales"
                                        : "Remove ticket"
                                    }
                                    className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {errors.ticketsTotal && (
                      <p className="mt-2 text-xs font-medium text-red-600">
                        {errors.ticketsTotal}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {serverError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {serverError}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between border-t border-gray-200 pt-5">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={submitting}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Back
                  </button>
                ) : (
                  <div />
                )}

                {step < STEPS.length ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? isEditMode
                        ? "Saving changes..."
                        : "Creating event..."
                      : isEditMode
                        ? "Save Changes"
                        : "Create Event"}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
