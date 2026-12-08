import { Router } from "express";

import {
  signupController,
  loginController,
  checkAuthSession,
  logoutController,
  updateProfileController,
} from "../controllers/user.controller";

import { validate } from "../middlewares/validate.middleware";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { signupSchema, loginSchema } from "../validators/auth.validators";

const authRouter = Router();

authRouter.post("/signup", validate(signupSchema), signupController);
authRouter.post("/login", validate(loginSchema), loginController);

authRouter.get("/getMe", checkAuthSession);
authRouter.post("/logout", logoutController);
authRouter.patch("/me", isAuthenticated, updateProfileController);

export default authRouter;
