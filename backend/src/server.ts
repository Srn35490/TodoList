import { env } from "./config/env";
import app from "./app";
import { prisma } from "./config/database";

const server = app.listen(env.PORT, "0.0.0.0");
const shutdown = () => {
    server.close(async () => {
        try{
            await prisma.$disconnect();
            process.exit(0);
        } catch {
            process.exit(1);
        }
    });    
};

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
