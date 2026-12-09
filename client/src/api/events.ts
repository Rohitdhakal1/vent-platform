import { api } from "./axios";
import {
  EventFormValues,
  EventResponse,
  EventsListResponse,
  TicketFormRow,
} from "../types/event";

const buildEventFormData = (
  values: EventFormValues,
  includeTickets: boolean
): FormData => {
  const formData = new FormData();

  formData.append("name", values.name.trim());
  formData.append("description", values.description.trim());
  formData.append("category", values.category.trim());
  formData.append("mode", values.mode);
  formData.append("venue", values.venue.trim());
  formData.append("date", values.date);
  formData.append("startTime", values.startTime);
  formData.append("endTime", values.endTime);
  formData.append("regStart", values.regStart);
  formData.append("regEnd", values.regEnd);
  formData.append("maxCapacity", String(values.maxCapacity));

  formData.append(
    "organizer",
    JSON.stringify({
      name: values.organizer.name.trim(),
      email: values.organizer.email.trim(),
      phone: values.organizer.phone.trim(),
    })
  );

  if (includeTickets) {
    const cleanTickets = values.tickets.map((t) => ({
      name: t.name.trim(),
      quantity: Number(t.quantity),
    }));
    formData.append("tickets", JSON.stringify(cleanTickets));
  }

  if (values.banner) {
    formData.append("banner", values.banner);
  }
  if (values.logo) {
    formData.append("logo", values.logo);
  }

  return formData;
};

export const listEventsApi = async (): Promise<EventsListResponse> => {
  const { data } = await api.get<EventsListResponse>("/events");
  return data;
};

export const getEventApi = async (id: string): Promise<EventResponse> => {
  const { data } = await api.get<EventResponse>(`/events/${id}`);
  return data;
};

export const createEventApi = async (
  values: EventFormValues
): Promise<EventResponse> => {
  const formData = buildEventFormData(values, true);
  const { data } = await api.post<EventResponse>("/events", formData);
  return data;
};

export const updateEventApi = async (
  id: string,
  values: EventFormValues
): Promise<EventResponse> => {
  const formData = buildEventFormData(values, false);
  const { data } = await api.put<EventResponse>(`/events/${id}`, formData);
  return data;
};

export const updateEventTicketsApi = async (
  id: string,
  tickets: TicketFormRow[]
): Promise<EventResponse> => {
  const payload = {
    tickets: tickets.map((t) => ({
      ...(t._id ? { _id: t._id } : {}),
      name: t.name.trim(),
      quantity: Number(t.quantity),
    })),
  };

  const { data } = await api.put<EventResponse>(
    `/events/${id}/tickets`,
    payload
  );
  return data;
};
