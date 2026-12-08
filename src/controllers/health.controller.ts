import type { Request, Response } from "express";
import pingDatabase from "../services/health.service";

function checkServer(req: Request, res: Response) {
  return res.status(200).json({
    status: "alive",
    timestamp: new Date().toISOString(),
  });
}

async function checkDB(req: Request, res: Response) {
  const dbResp = await pingDatabase();
  if (!dbResp) {
    return res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
    });
  }
  return res.status(200).json({
    status: "healthy",
    database: "connected",
  });
}

export { checkDB, checkServer };
