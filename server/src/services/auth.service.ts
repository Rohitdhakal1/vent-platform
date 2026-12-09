import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { Organization } from "../models/Organization";
import { AppError } from "../utils/AppError";
import { uploadImage } from "../utils/uploadImage";

export interface SignupInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  description?: string;
}

export interface SafeOrg {
  _id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string;
  description: string;
  createdAt: Date;
}

interface OrgDocLike {
  _id: { toString(): string };
  name: string;
  email: string;
  phone: string;
  logoUrl: string;
  description: string;
  createdAt: Date;
}

const toSafeOrg = (org: OrgDocLike): SafeOrg => ({
  _id: org._id.toString(),
  name: org.name,
  email: org.email,
  phone: org.phone,
  logoUrl: org.logoUrl,
  description: org.description,
  createdAt: org.createdAt,
});

const signToken = (orgId: string): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError("JWT secret is not configured", 500);
  }

  const expiresIn = (process.env.JWT_EXPIRES_IN ||
    "7d") as SignOptions["expiresIn"];
  return jwt.sign({ orgId }, secret, { expiresIn });
};

export const signupOrg = async (
  input: SignupInput,
  logoFile?: Express.Multer.File
): Promise<{ org: SafeOrg; token: string }> => {
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await Organization.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An organization with this email already exists", 409);
  }

  let logoUrl = "";
  if (logoFile) {
    logoUrl = await uploadImage(logoFile.buffer, "event-platform/logos");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    const org = await Organization.create({
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      passwordHash,
      logoUrl,
      description: input.description?.trim() || "",
    });

    const safeOrg = toSafeOrg(org);
    const token = signToken(safeOrg._id);
    return { org: safeOrg, token };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr.code === 11000) {
      throw new AppError("An organization with this email already exists", 409);
    }
    throw err;
  }
};

export const loginOrg = async (
  email: string,
  password: string
): Promise<{ org: SafeOrg; token: string }> => {
  const normalizedEmail = email.trim().toLowerCase();
  const org = await Organization.findOne({ email: normalizedEmail }).select(
    "+passwordHash"
  );

  if (!org) {
    throw new AppError("Invalid email or password", 401);
  }

  const isMatch = await bcrypt.compare(password, org.passwordHash);
  if (!isMatch) {
    throw new AppError("Invalid email or password", 401);
  }

  const safeOrg = toSafeOrg(org);
  const token = signToken(safeOrg._id);
  return { org: safeOrg, token };
};

export const getOrgById = async (orgId: string): Promise<SafeOrg> => {
  const org = await Organization.findById(orgId);
  if (!org) {
    throw new AppError("Organization not found", 404);
  }
  return toSafeOrg(org);
};
