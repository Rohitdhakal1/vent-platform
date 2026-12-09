import { Event } from "../models/Event";

export const slugify = (text: string): string => {
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return cleaned || "event";
};

export const generateUniqueEventSlug = async (
  name: string,
  date: Date
): Promise<string> => {
  const year = date.getUTCFullYear();
  const baseSlug = `${slugify(name)}-${year}`;

  let candidate = baseSlug;
  let counter = 2;

  while (await Event.exists({ slug: candidate })) {
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return candidate;
};
