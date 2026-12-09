import { NextFunction, Request, Response } from "express";
import Joi from "joi";
import { AppError } from "../utils/AppError";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE_PATTERN = /^\d{10}$/;

const parseJsonField = (value: unknown, fieldName: string): unknown => {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    throw new AppError(`Invalid JSON format for ${fieldName}`, 400);
  }
};

export const parseEventMultipartFields = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  try {
    if (req.body.organizer !== undefined) {
      const parsed = parseJsonField(req.body.organizer, "organizer");
      if (parsed === undefined) {
        delete req.body.organizer;
      } else {
        req.body.organizer = parsed;
      }
    }

    if (req.body.tickets !== undefined) {
      const parsed = parseJsonField(req.body.tickets, "tickets");
      if (parsed === undefined) {
        delete req.body.tickets;
      } else {
        req.body.tickets = parsed;
      }
    }

    next();
  } catch (err) {
    next(err);
  }
};

export const validateEventSchedule = (
  date: Date,
  startTime: string,
  endTime: string,
  regStart: Date,
  regEnd: Date
): void => {
  if (endTime <= startTime) {
    throw new AppError("End time must be after start time", 400);
  }

  if (regEnd.getTime() <= regStart.getTime()) {
    throw new AppError("Registration end must be after registration start", 400);
  }

  if (regEnd.getTime() > date.getTime()) {
    throw new AppError("Registration end cannot be after the event date", 400);
  }
};

const organizerSchema = Joi.object({
  name: Joi.string().trim().max(100).allow("").optional(),
  email: Joi.string().trim().lowercase().email().allow("").optional().messages({
    "string.email": "Organizer email must be valid",
  }),
  phone: Joi.string()
    .trim()
    .pattern(PHONE_PATTERN)
    .allow("")
    .optional()
    .messages({
      "string.pattern.base": "Organizer phone must be a 10-digit number",
    }),
});

const ticketInputSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required().messages({
    "string.empty": "Ticket name is required",
    "any.required": "Ticket name is required",
  }),
  quantity: Joi.number().integer().min(1).required().messages({
    "number.base": "Ticket quantity must be a number",
    "number.min": "Ticket quantity must be at least 1",
    "any.required": "Ticket quantity is required",
  }),
});

const timeField = Joi.string().trim().pattern(TIME_PATTERN).messages({
  "string.pattern.base": "Time must be in HH:MM (24-hour) format",
  "string.empty": "Time is required",
  "any.required": "Time is required",
});

const scheduleOrderHelper = (
  value: {
    date?: Date;
    startTime?: string;
    endTime?: string;
    regStart?: Date;
    regEnd?: Date;
  },
  helpers: Joi.CustomHelpers
) => {
  if (value.startTime && value.endTime && value.endTime <= value.startTime) {
    return helpers.message({ custom: "End time must be after start time" });
  }

  if (
    value.regStart &&
    value.regEnd &&
    new Date(value.regEnd).getTime() <= new Date(value.regStart).getTime()
  ) {
    return helpers.message({
      custom: "Registration end must be after registration start",
    });
  }

  if (
    value.regEnd &&
    value.date &&
    new Date(value.regEnd).getTime() > new Date(value.date).getTime()
  ) {
    return helpers.message({
      custom: "Registration end cannot be after the event date",
    });
  }

  return value;
};

export const createEventSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).required().messages({
    "string.empty": "Event name is required",
    "string.min": "Event name must be at least 2 characters",
    "any.required": "Event name is required",
  }),
  description: Joi.string().trim().max(5000).allow("").optional(),
  category: Joi.string().trim().max(100).allow("").optional(),
  date: Joi.date().iso().required().messages({
    "date.base": "Event date must be a valid date",
    "any.required": "Event date is required",
  }),
  startTime: timeField.required(),
  endTime: timeField.required(),
  mode: Joi.string().valid("online", "offline").required().messages({
    "any.only": "Mode must be either online or offline",
    "any.required": "Event mode is required",
  }),
  venue: Joi.string().trim().max(300).allow("").optional(),
  organizer: organizerSchema.optional(),
  maxCapacity: Joi.number().integer().min(1).required().messages({
    "number.base": "Max capacity must be a number",
    "number.min": "Max capacity must be at least 1",
    "any.required": "Max capacity is required",
  }),
  regStart: Joi.date().iso().required().messages({
    "date.base": "Registration start must be a valid date",
    "any.required": "Registration start is required",
  }),
  regEnd: Joi.date().iso().required().messages({
    "date.base": "Registration end must be a valid date",
    "any.required": "Registration end is required",
  }),
  tickets: Joi.array().items(ticketInputSchema).default([]),
}).custom((value, helpers) => {
  const scheduleCheck = scheduleOrderHelper(value, helpers);
  if (scheduleCheck !== value) {
    return scheduleCheck;
  }

  const totalTickets = (value.tickets as Array<{ quantity: number }>).reduce(
    (sum, t) => sum + t.quantity,
    0
  );
  if (totalTickets > value.maxCapacity) {
    return helpers.message({
      custom: "Sum of ticket quantities cannot exceed max capacity",
    });
  }

  return value;
});

export const updateEventSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).optional().messages({
    "string.empty": "Event name cannot be empty",
    "string.min": "Event name must be at least 2 characters",
  }),
  description: Joi.string().trim().max(5000).allow("").optional(),
  category: Joi.string().trim().max(100).allow("").optional(),
  date: Joi.date().iso().optional().messages({
    "date.base": "Event date must be a valid date",
  }),
  startTime: timeField.optional(),
  endTime: timeField.optional(),
  mode: Joi.string().valid("online", "offline").optional().messages({
    "any.only": "Mode must be either online or offline",
  }),
  venue: Joi.string().trim().max(300).allow("").optional(),
  organizer: organizerSchema.optional(),
  maxCapacity: Joi.number().integer().min(1).optional().messages({
    "number.base": "Max capacity must be a number",
    "number.min": "Max capacity must be at least 1",
  }),
  regStart: Joi.date().iso().optional().messages({
    "date.base": "Registration start must be a valid date",
  }),
  regEnd: Joi.date().iso().optional().messages({
    "date.base": "Registration end must be a valid date",
  }),
}).custom(scheduleOrderHelper);

export const updateTicketsSchema = Joi.object({
  tickets: Joi.array()
    .items(
      Joi.object({
        _id: Joi.string().trim().hex().length(24).optional().messages({
          "string.hex": "Ticket ID must be a valid ID",
          "string.length": "Ticket ID must be a valid ID",
        }),
        name: Joi.string().trim().min(1).max(100).required().messages({
          "string.empty": "Ticket name is required",
          "any.required": "Ticket name is required",
        }),
        quantity: Joi.number().integer().min(1).required().messages({
          "number.base": "Ticket quantity must be a number",
          "number.min": "Ticket quantity must be at least 1",
          "any.required": "Ticket quantity is required",
        }),
      })
    )
    .required()
    .messages({
      "any.required": "Tickets array is required",
    }),
});

export const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid("draft", "published", "closed", "cancelled")
    .required()
    .messages({
      "any.only": "Status must be draft, published, closed, or cancelled",
      "any.required": "Status is required",
    }),
});
