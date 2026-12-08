import { Router } from "express";
import { checkServer, checkDB } from "../controllers/health.controller";

const healthRouter = Router();

healthRouter.get("/server", checkServer);
healthRouter.get("/db", checkDB);

export default healthRouter;
