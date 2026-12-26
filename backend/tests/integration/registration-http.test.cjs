const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");

const url = new URL(process.env.DATABASE_URL || "");

if (
    url.hostname !== "127.0.0.1" ||
    url.pathname !== "/appointment_booking_test"
) {
    throw new Error("Use the local test database.");
}

const db = require("../../src/config/prisma.cjs");
const { createApp } = require("../../src/app.cjs");

test("Customer registration integration", async t => {
    const email = `${randomUUID()}@example.test`;
    const password = "TestPassword123!";

    let server;

    const data = {
        name: "Registration Test",
        email,
        phone: "0590000000",
        password
    };

    async function register(body) {
        const response = await fetch(
            `http://127.0.0.1:${server.address().port}/api/v1/auth/register`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            }
        );

        return {
            status: response.status,
            body: await response.json()
        };
    }

    try {
        const app = createApp({
            db,
            jwtSecret: randomUUID() + randomUUID()
        });

        server = await new Promise((resolve, reject) => {
            const instance = app.listen(
                0,
                "127.0.0.1",
                () => resolve(instance)
            );

            instance.once("error", reject);
        });

        await t.test("Customer registration succeeds", async () => {
            const result = await register(data);

            assert.equal(result.status, 201);
            assert.equal(result.body.role, "CUSTOMER");
            assert.equal("passwordHash" in result.body, false);
        });

        await t.test("Password is stored as a hash", async () => {
            const user = await db.user.findUnique({
                where: { email }
            });

            assert.ok(user);
            assert.notEqual(user.passwordHash, password);
            assert.equal(
                await bcrypt.compare(password, user.passwordHash),
                true
            );
        });

        await t.test("Duplicate email is rejected", async () => {
            const result = await register(data);

            assert.equal(result.status, 409);
        });

        await t.test("Missing required fields are rejected", async () => {
            const result = await register({ email });

            assert.equal(result.status, 400);
        });

        await t.test("Role injection is rejected", async () => {
            const result = await register({
                ...data,
                role: "ADMIN"
            });

            assert.equal(result.status, 400);
        });

    } finally {
        try {
            if (server) {
                await new Promise(resolve =>
                    server.close(resolve)
                );
            }

            await db.user.deleteMany({
                where: { email }
            });
        } finally {
            await db.$disconnect();
        }
    }
});
