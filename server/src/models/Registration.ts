import { Schema, model } from "mongoose";

const registrationSchema = new Schema(
    {
        eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
        orgId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
        ticketId: { type: Schema.Types.ObjectId, required: true },
        ticketName: { type: String, required: true },
        regCode: { type: String, required: true, unique: true },
        name: { type: String, required: true },
        email: { type: String, required: true, lowercase: true, trim: true },
        phone: { type: String, required: true },
        answers: { type: Map, of: Schema.Types.Mixed, default: {} },
    },
    { timestamps: true }
);

registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });

export const Registration = model("Registration", registrationSchema);