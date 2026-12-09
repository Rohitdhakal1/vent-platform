import { Request, Response } from "express";
import {
  createEvent,
  deleteOrgEvent,
  EventImageFiles,
  getOrgEventById,
  listOrgEvents,
  updateOrgEvent,
  updateOrgEventStatus,
  updateOrgEventTickets,
} from "../services/event.service";
import { asyncHandler } from "../utils/asyncHandler";

const getEventId = (req: Request): string =>
  Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

const extractEventFiles = (req: Request): EventImageFiles => {
  const files = req.files as
    | Record<string, Express.Multer.File[]>
    | undefined;

  return {
    banner: files?.banner?.[0],
    logo: files?.logo?.[0],
  };
};

export const create = asyncHandler(async (req: Request, res: Response) => {
  const event = await createEvent(req.orgId!, req.body, extractEventFiles(req));
  res.status(201).json({ success: true, event });
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const events = await listOrgEvents(req.orgId!);
  res.status(200).json({ success: true, events });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const event = await getOrgEventById(getEventId(req), req.orgId!);
  res.status(200).json({ success: true, event });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const event = await updateOrgEvent(
    getEventId(req),
    req.orgId!,
    req.body,
    extractEventFiles(req)
  );
  res.status(200).json({ success: true, event });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await deleteOrgEvent(getEventId(req), req.orgId!);
  res.status(200).json({ success: true, message: "Event deleted" });
});

export const updateTickets = asyncHandler(
  async (req: Request, res: Response) => {
    const event = await updateOrgEventTickets(
      getEventId(req),
      req.orgId!,
      req.body.tickets
    );
    res.status(200).json({ success: true, event });
  }
);

export const updateStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const event = await updateOrgEventStatus(
      getEventId(req),
      req.orgId!,
      req.body.status
    );
    res.status(200).json({ success: true, event });
  }
);
