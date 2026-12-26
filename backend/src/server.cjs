require("dotenv").config();

const prisma = require("./config/prisma.cjs");

const {
    createApp
} = require("./app.cjs");

async function start() {
    const port = Number(process.env.PORT || 3000);
    const host =
        process.env.HOST || "127.0.0.1";

    const app = createApp();

    await prisma.$connect();

    console.log("Database connected successfully");

    const server = app.listen(port, host, () => {
        console.log(
            `API running at http://${host}:${port}/api/v1`
        );
    });

    async function shutdown() {
        server.close(async () => {
            await prisma.$disconnect();
            process.exit(0);
        });
    }

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

start().catch(async error => {
    console.error("Server startup failed:", error.message);

    await prisma.$disconnect();
    process.exit(1);
});
