import session from "express-session";
import { env } from "./env";
export const sessionMiddleware = session({
  name: "sessionId",

  secret: env.SESSION_SECRET,

  resave: false, //Don't save the session back to the session store if it hasn't been modified during the request.
  saveUninitialized: false,

  cookie: {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 1000 * 60 * 60 * 24, //1day
  },
});
