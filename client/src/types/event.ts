export type EventMode = "online" | "offline";

export type EventStatus = "draft" | "published" | "closed" | "cancelled";

export interface EventOrganizer {
  name: string;
  email: string;
  phone: string;
}

export interface EventTicket {
  _id: string;
  name: string;
  quantity: number;
  sold: number;
  remaining: number;
}

export interface EventItem {
  _id: string;
  orgId: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: string;
  organizer: EventOrganizer;
  bannerUrl: string;
  logoUrl: string;
  status: EventStatus;
  maxCapacity: number;
  seatsLeft: number;
  regStart: string;
  regEnd: string;
  tickets: EventTicket[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TicketFormRow {
  _id?: string;
  name: string;
  quantity: number;
  sold?: number;
}

export interface EventFormValues {
  name: string;
  description: string;
  category: string;
  mode: EventMode;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
  regStart: string;
  regEnd: string;
  organizer: EventOrganizer;
  banner: File | null;
  logo: File | null;
  maxCapacity: number;
  tickets: TicketFormRow[];
}

export interface EventResponse {
  success: boolean;
  event: EventItem;
}

export interface EventsListResponse {
  success: boolean;
  events: EventItem[];
}
