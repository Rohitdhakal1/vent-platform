import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError";

declare global {
  namespace Express {
    interface Request {
      orgId?: string;
    }
  }
}

interface TokenPayload {
  orgId: string;
}

export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const token = req.cookies?.token;
  if (!token) {
    return next(new AppError("Authentication required", 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new AppError("JWT secret is not configured", 500));
  }

  try {
    const decoded = jwt.verify(token, secret) as TokenPayload;
    if (!decoded.orgId) {
      return next(new AppError("Invalid authentication token", 401));
    }
    req.orgId = decoded.orgId;
    next();
  } catch {
    next(new AppError("Invalid or expired authentication token", 401));
  }
};
