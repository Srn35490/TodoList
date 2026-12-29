import express from "express";
import cors from "cors";
import { env } from "./config/env";
import cookieParser from "cookie-parser";
import { prisma } from "./config/database";
import helmet from "helmet";
import authRoutes from "./routes/auth.routes";
import taskRoutes from "./routes/task.routes";
import { errorHandler } from "./middleware/error.middleware";
const app = express();
app.disable("x-powered-by");
app.use(helmet());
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

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

app.use((_req, res) => {
    res.status(404).json({
        message: "Resource not found"
    });
});

app.use(errorHandler);

export default app;