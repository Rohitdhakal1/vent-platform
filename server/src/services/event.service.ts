import mongoose from "mongoose";
import { Event } from "../models/Event";
import { Registration } from "../models/Registration";
import { AppError } from "../utils/AppError";
import { generateUniqueEventSlug } from "../utils/slugify";
import { uploadImage } from "../utils/uploadImage";
import { validateEventSchedule } from "../validators/event.validator";

export type EventStatus = "draft" | "published" | "closed" | "cancelled";

export interface OrganizerInput {
  name?: string;
  email?: string;
  phone?: string;
}

export interface TicketInput {
  _id?: string;
  name: string;
  quantity: number;
}

export interface CreateEventInput {
  name: string;
  description?: string;
  category?: string;
  date: Date | string;
  startTime: string;
  endTime: string;
  mode: "online" | "offline";
  venue?: string;
  organizer?: OrganizerInput;
  maxCapacity: number;
  regStart: Date | string;
  regEnd: Date | string;
  tickets?: TicketInput[];
}

export interface UpdateEventInput {
  name?: string;
  description?: string;
  category?: string;
  date?: Date | string;
  startTime?: string;
  endTime?: string;
  mode?: "online" | "offline";
  venue?: string;
  organizer?: OrganizerInput;
  maxCapacity?: number;
  regStart?: Date | string;
  regEnd?: Date | string;
}

export interface EventImageFiles {
  banner?: Express.Multer.File;
  logo?: Express.Multer.File;
}

const DEFAULT_LANDING_SECTIONS = [
  { id: "about", type: "about", title: "About", visible: true, data: {} },
  {
    id: "highlights",
    type: "highlights",
    title: "Highlights",
    visible: true,
    data: {},
  },
  { id: "schedule", type: "schedule", title: "Schedule", visible: true, data: {} },
  { id: "speakers", type: "speakers", title: "Speakers", visible: true, data: {} },
  { id: "sponsors", type: "sponsors", title: "Sponsors", visible: true, data: {} },
  { id: "venue", type: "venue", title: "Venue", visible: true, data: {} },
  { id: "faq", type: "faq", title: "FAQ", visible: true, data: {} },
  { id: "contact", type: "contact", title: "Contact", visible: true, data: {} },
];

const ensureValidEventId = (eventId: string): void => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError("Event not found", 404);
  }
};

const uploadEventImages = async (
  files: EventImageFiles
): Promise<{ bannerUrl?: string; logoUrl?: string }> => {
  const [bannerUrl, logoUrl] = await Promise.all([
    files.banner
      ? uploadImage(files.banner.buffer, "event-platform/event-banners")
      : Promise.resolve(undefined),
    files.logo
      ? uploadImage(files.logo.buffer, "event-platform/event-logos")
      : Promise.resolve(undefined),
  ]);

  return { bannerUrl, logoUrl };
};

export const createEvent = async (
  orgId: string,
  input: CreateEventInput,
  files: EventImageFiles = {}
) => {
  const eventDate = new Date(input.date);
  const regStartDate = new Date(input.regStart);
  const regEndDate = new Date(input.regEnd);

  validateEventSchedule(
    eventDate,
    input.startTime,
    input.endTime,
    regStartDate,
    regEndDate
  );

  const rawTickets = input.tickets ?? [];
  const totalTickets = rawTickets.reduce((sum, t) => sum + t.quantity, 0);
  if (totalTickets > input.maxCapacity) {
    throw new AppError("Sum of ticket quantities cannot exceed max capacity", 400);
  }

  const [slug, uploaded] = await Promise.all([
    generateUniqueEventSlug(input.name, eventDate),
    uploadEventImages(files),
  ]);

  const tickets = rawTickets.map((ticket) => ({
    name: ticket.name.trim(),
    quantity: ticket.quantity,
    sold: 0,
    remaining: ticket.quantity,
  }));

  const event = await Event.create({
    orgId,
    name: input.name.trim(),
    slug,
    description: input.description?.trim() || "",
    category: input.category?.trim() || "",
    date: eventDate,
    startTime: input.startTime,
    endTime: input.endTime,
    mode: input.mode,
    venue: input.venue?.trim() || "",
    organizer: {
      name: input.organizer?.name?.trim() || "",
      email: input.organizer?.email?.trim().toLowerCase() || "",
      phone: input.organizer?.phone?.trim() || "",
    },
    bannerUrl: uploaded.bannerUrl || "",
    logoUrl: uploaded.logoUrl || "",
    status: "draft",
    maxCapacity: input.maxCapacity,
    seatsLeft: input.maxCapacity,
    regStart: regStartDate,
    regEnd: regEndDate,
    tickets,
    landing: {
      template: "classic",
      theme: {
        primaryColor: "#4f46e5",
        fontFamily: "Inter",
        background: "light",
      },
      sections: DEFAULT_LANDING_SECTIONS.map((section) => ({
        ...section,
        data: {},
      })),
    },
  });

  return event;
};

export const listOrgEvents = async (orgId: string) => {
  return Event.find({ orgId }).sort({ createdAt: -1 });
};

export const getOrgEventById = async (eventId: string, orgId: string) => {
  ensureValidEventId(eventId);

  const event = await Event.findOne({ _id: eventId, orgId });
  if (!event) {
    throw new AppError("Event not found", 404);
  }

  return event;
};

export const updateOrgEvent = async (
  eventId: string,
  orgId: string,
  input: UpdateEventInput,
  files: EventImageFiles = {}
) => {
  ensureValidEventId(eventId);

  const event = await Event.findOne({ _id: eventId, orgId });
  if (!event) {
    throw new AppError("Event not found", 404);
  }

  const nextDate = input.date !== undefined ? new Date(input.date) : event.date;
  const nextStartTime = input.startTime ?? event.startTime;
  const nextEndTime = input.endTime ?? event.endTime;
  const nextRegStart =
    input.regStart !== undefined ? new Date(input.regStart) : event.regStart;
  const nextRegEnd =
    input.regEnd !== undefined ? new Date(input.regEnd) : event.regEnd;

  validateEventSchedule(
    nextDate,
    nextStartTime,
    nextEndTime,
    nextRegStart,
    nextRegEnd
  );

  if (input.maxCapacity !== undefined) {
    const totalSold = event.tickets.reduce((sum, t) => sum + t.sold, 0);
    if (input.maxCapacity < totalSold) {
      throw new AppError(
        `Max capacity cannot be lower than total tickets sold (${totalSold})`,
        400
      );
    }
    event.maxCapacity = input.maxCapacity;
    event.seatsLeft = input.maxCapacity - totalSold;
  }

  const uploaded = await uploadEventImages(files);

  if (input.name !== undefined) event.name = input.name.trim();
  if (input.description !== undefined) {
    event.description = input.description.trim();
  }
  if (input.category !== undefined) event.category = input.category.trim();
  event.date = nextDate;
  event.startTime = nextStartTime;
  event.endTime = nextEndTime;
  if (input.mode !== undefined) event.mode = input.mode;
  if (input.venue !== undefined) event.venue = input.venue.trim();
  event.regStart = nextRegStart;
  event.regEnd = nextRegEnd;

  if (input.organizer !== undefined) {
    event.organizer = {
      name: input.organizer.name?.trim() ?? event.organizer?.name ?? "",
      email:
        input.organizer.email?.trim().toLowerCase() ??
        event.organizer?.email ??
        "",
      phone: input.organizer.phone?.trim() ?? event.organizer?.phone ?? "",
    };
  }

  if (uploaded.bannerUrl !== undefined) event.bannerUrl = uploaded.bannerUrl;
  if (uploaded.logoUrl !== undefined) event.logoUrl = uploaded.logoUrl;

  await event.save();
  return event;
};

export const deleteOrgEvent = async (eventId: string, orgId: string) => {
  ensureValidEventId(eventId);

  const event = await Event.findOneAndDelete({ _id: eventId, orgId });
  if (!event) {
    throw new AppError("Event not found", 404);
  }

  await Registration.deleteMany({ eventId: event._id });
};

export const updateOrgEventTickets = async (
  eventId: string,
  orgId: string,
  ticketsInput: TicketInput[]
) => {
  ensureValidEventId(eventId);

  const event = await Event.findOne({ _id: eventId, orgId });
  if (!event) {
    throw new AppError("Event not found", 404);
  }

  const totalQuantity = ticketsInput.reduce((sum, t) => sum + t.quantity, 0);
  if (totalQuantity > event.maxCapacity) {
    throw new AppError(
      `Sum of ticket quantities (${totalQuantity}) cannot exceed max capacity (${event.maxCapacity})`,
      400
    );
  }

  const existingById = new Map(
    event.tickets.map((ticket) => [ticket._id.toString(), ticket])
  );
  const keptIds = new Set<string>();

  const nextTickets = ticketsInput.map((ticket) => {
    if (!ticket._id) {
      return {
        name: ticket.name.trim(),
        quantity: ticket.quantity,
        sold: 0,
        remaining: ticket.quantity,
      };
    }

    if (keptIds.has(ticket._id)) {
      throw new AppError(`Duplicate ticket ID: ${ticket._id}`, 400);
    }

    const existing = existingById.get(ticket._id);
    if (!existing) {
      throw new AppError(`Ticket not found: ${ticket._id}`, 400);
    }

    if (ticket.quantity < existing.sold) {
      throw new AppError(
        `Ticket "${ticket.name}" quantity cannot be less than sold (${existing.sold})`,
        400
      );
    }

    keptIds.add(ticket._id);

    return {
      _id: existing._id,
      name: ticket.name.trim(),
      quantity: ticket.quantity,
      sold: existing.sold,
      remaining: ticket.quantity - existing.sold,
    };
  });

  for (const existing of event.tickets) {
    if (!keptIds.has(existing._id.toString()) && existing.sold > 0) {
      throw new AppError(
        `Cannot remove ticket "${existing.name}" because ${existing.sold} ticket(s) have already been sold`,
        400
      );
    }
  }

  const totalSold = nextTickets.reduce((sum, t) => sum + t.sold, 0);
  event.set("tickets", nextTickets);
  event.seatsLeft = event.maxCapacity - totalSold;

  await event.save();
  return event;
};

export const updateOrgEventStatus = async (
  eventId: string,
  orgId: string,
  status: EventStatus
) => {
  ensureValidEventId(eventId);

  const event = await Event.findOneAndUpdate(
    { _id: eventId, orgId },
    { status },
    { new: true }
  );

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  return event;
};
