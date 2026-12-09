import { Router } from "express";
import {
  create,
  getOne,
  list,
  remove,
  update,
  updateStatus,
  updateTickets,
} from "../controllers/event.controller";
import { requireAuth } from "../middlewares/requireAuth";
import { upload } from "../middlewares/upload";
import { validate } from "../middlewares/validate";
import {
  createEventSchema,
  parseEventMultipartFields,
  updateEventSchema,
  updateStatusSchema,
  updateTicketsSchema,
} from "../validators/event.validator";

const uploadEventMedia = upload.fields([
  { name: "banner", maxCount: 1 },
  { name: "logo", maxCount: 1 },
]);

export const eventRouter = Router();

eventRouter.use(requireAuth);

eventRouter.post(
  "/",
  uploadEventMedia,
  parseEventMultipartFields,
  validate(createEventSchema),
  create
);

eventRouter.get("/", list);
eventRouter.get("/:id", getOne);

eventRouter.put(
  "/:id",
  uploadEventMedia,
  parseEventMultipartFields,
  validate(updateEventSchema),
  update
);

eventRouter.delete("/:id", remove);
eventRouter.put("/:id/tickets", validate(updateTicketsSchema), updateTickets);
eventRouter.patch("/:id/status", validate(updateStatusSchema), updateStatus);
