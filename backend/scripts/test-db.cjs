const prisma = require("../src/config/prisma.cjs");

async function main() {
    console.log("Testing database connection...");

    try {
        await prisma.$connect();
        await prisma.$queryRaw`SELECT 1`;
        console.log("Database connected successfully");
    } catch (error) {
        console.error("Database connection failed:", error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

main();
