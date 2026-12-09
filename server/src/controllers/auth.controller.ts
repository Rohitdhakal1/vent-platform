import { CookieOptions, Request, Response } from "express";
import { getOrgById, loginOrg, signupOrg } from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const getCookieOptions = (): CookieOptions => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    maxAge: SEVEN_DAYS_MS,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
  };
};

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { org, token } = await signupOrg(req.body, req.file);
  res.cookie("token", token, getCookieOptions());
  res.status(201).json({ success: true, org });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const { org, token } = await loginOrg(email, password);
  res.cookie("token", token, getCookieOptions());
  res.status(200).json({ success: true, org });
});

export const logout = (_req: Request, res: Response): void => {
  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie("token", clearOptions);
  res.status(200).json({ success: true, message: "Logged out" });
};

export const me = asyncHandler(async (req: Request, res: Response) => {
  const org = await getOrgById(req.orgId!);
  res.status(200).json({ success: true, org });
});
