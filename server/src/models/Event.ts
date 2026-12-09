import { Schema, model } from "mongoose";

const ticketSchema = new Schema({
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    sold: { type: Number, default: 0 },
    remaining: { type: Number, required: true },
});

const formFieldSchema = new Schema({
    label: { type: String, required: true },
    type: {
        type: String,
        enum: ["short_text", "long_text", "email", "phone", "number", "dropdown", "radio", "checkbox", "date"],
        required: true,
    },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    order: { type: Number, default: 0 },
});

const sectionSchema = new Schema(
    {
        id: { type: String, required: true },
        type: {
            type: String,
            enum: ["about", "highlights", "schedule", "speakers", "sponsors", "venue", "faq", "contact"],
            required: true,
        },
        title: { type: String, default: "" },
        visible: { type: Boolean, default: true },
        data: { type: Schema.Types.Mixed, default: {} },
    },
    { _id: false }
);

const eventSchema = new Schema(
    {
        orgId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
        name: { type: String, required: true, trim: true },
        slug: { type: String, required: true, unique: true },
        description: { type: String, default: "" },
        category: { type: String, default: "" },
        date: { type: Date, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        mode: { type: String, enum: ["online", "offline"], required: true },
        venue: { type: String, default: "" },
        organizer: {
            name: { type: String, default: "" },
            email: { type: String, default: "" },
            phone: { type: String, default: "" },
        },
        bannerUrl: { type: String, default: "" },
        logoUrl: { type: String, default: "" },
        status: {
            type: String,
            enum: ["draft", "published", "closed", "cancelled"],
            default: "draft",
        },
        maxCapacity: { type: Number, required: true, min: 1 },
        seatsLeft: { type: Number, required: true },
        regStart: { type: Date, required: true },
        regEnd: { type: Date, required: true },
        tickets: { type: [ticketSchema], default: [] },
        formFields: { type: [formFieldSchema], default: [] },
        landing: {
            template: { type: String, default: "classic" },
            theme: {
                primaryColor: { type: String, default: "#4f46e5" },
                fontFamily: { type: String, default: "Inter" },
                background: { type: String, enum: ["light", "dark"], default: "light" },
            },
            sections: { type: [sectionSchema], default: [] },
        },
    },
    { timestamps: true }
);

export const Event = model("Event", eventSchema);