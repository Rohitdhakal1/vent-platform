import { Schema, model, Types } from "mongoose";

const organizationSchema = new Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        phone: { type: String, required: true },
        passwordHash: { type: String, required: true, select: false },
        logoUrl: { type: String, default: "" },
        description: { type: String, default: "" },
    },
    { timestamps: true }
);

export const Organization = model("Organization", organizationSchema);