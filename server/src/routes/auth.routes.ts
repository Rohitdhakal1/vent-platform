import { Router } from "express";
import { login, logout, me, signup } from "../controllers/auth.controller";
import { requireAuth } from "../middlewares/requireAuth";
import { upload } from "../middlewares/upload";
import { validate } from "../middlewares/validate";
import { loginSchema, signupSchema } from "../validators/auth.validator";

export const authRouter = Router();

authRouter.post("/signup", upload.single("logo"), validate(signupSchema), signup);
authRouter.post("/login", validate(loginSchema), login);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, me);
