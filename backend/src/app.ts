import express from "express";
import cors from "cors";
import { env } from "./config/env";
import cookieParser from "cookie-parser";
import { prisma } from "./config/database";

const app = express();
app.disable("x-powered-by");
app.use(
    cors({
        origin: env.FRONTEND_URL,
        credentials: true
    })
);

app.use(express.json({limit: "100kb"}));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
    res.status(200).json({status: "ok"});
});

app.get("/api/ready", async (_req, res) => {
    try{
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({status: "ready"});
    }catch{
        res.status(503).json({status: "unavailable"});
    }
});

app.use((_req, res) => {
    res.status(404).json({
        message: "Resource not found"
    });
});

export default app;