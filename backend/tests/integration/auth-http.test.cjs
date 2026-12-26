const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const bcrypt = require("bcryptjs");
const express = require("express");

const databaseUrl = new URL(
    process.env.DATABASE_URL || ""
);

if (
    databaseUrl.hostname !== "127.0.0.1" ||
    databaseUrl.pathname !== "/appointment_booking_test"
) {
    throw new Error(
        "Use the isolated local test database."
    );
}

const prisma = require("../../src/config/prisma.cjs");

const {
    createApp
} = require("../../src/app.cjs");

const {
    createAuthRepository
} = require("../../src/repositories/auth.repository.cjs");

const {
    createAuthenticate,
    requireRole
} = require("../../src/middleware/auth.middleware.cjs");

test("Authentication and authorization integration", async t => {
    const id = randomUUID();
    const email = `${id}@example.test`;
    const password = "TestPassword123!";
    const secret = randomUUID() + randomUUID();

    let token;
    let server;
    let roleServer;
    let base;

    async function request(path, body, accessToken) {
        const response = await fetch(
            `${base}${path}`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",

                    ...(accessToken
                        ? {
                            Authorization:
                                `Bearer ${accessToken}`
                        }
                        : {})
                },

                ...(body !== undefined
                    ? { body: JSON.stringify(body) }
                    : {})
            }
        );

        return {
            status: response.status,
            body: await response.json()
        };
    }

    async function listen(app) {
        return new Promise(resolve => {
            const instance = app.listen(
                0,
                "127.0.0.1",
                () => resolve(instance)
            );
        });
    }

    async function close(instance) {
        if (!instance) return;

        await new Promise((resolve, reject) => {
            instance.close(error => {
                if (error) reject(error);
                else resolve();
            });
        });
    }

    try {
        await prisma.user.create({
            data: {
                id,
                name: "Authentication Test",
                email,
                phone: "0590000000",
                passwordHash:
                    await bcrypt.hash(password, 10),
                role: "CUSTOMER",
                isActive: true
            }
        });

        const app = createApp({
            db: prisma,
            jwtSecret: secret
        });

        server = await listen(app);

        base =
            `http://127.0.0.1:${server.address().port}/api/v1`;

        await t.test(
            "Valid credentials return JWT",
            async () => {
                const result = await request(
                    "/auth/login",
                    { email, password }
                );

                assert.equal(result.status, 200);
                assert.ok(result.body.token);

                token = result.body.token;
            }
        );

        await t.test(
            "Password hash is not exposed",
            async () => {
                const result = await request(
                    "/auth/login",
                    { email, password }
                );

                assert.equal(result.status, 200);
                assert.equal(
                    "passwordHash" in result.body.user,
                    false
                );
            }
        );

        await t.test(
            "Wrong password returns 401",
            async () => {
                const result = await request(
                    "/auth/login",
                    {
                        email,
                        password: "IncorrectPassword"
                    }
                );

                assert.equal(result.status, 401);
            }
        );

        await t.test(
            "Missing credentials return 400",
            async () => {
                const result = await request(
                    "/auth/login",
                    {}
                );

                assert.equal(result.status, 400);
            }
        );

        await t.test(
            "Missing JWT returns 401",
            async () => {
                const result = await request(
                    "/auth/logout"
                );

                assert.equal(result.status, 401);
            }
        );

        await t.test(
            "Invalid JWT returns 401",
            async () => {
                const result = await request(
                    "/auth/logout",
                    undefined,
                    "invalid-token"
                );

                assert.equal(result.status, 401);
            }
        );

        await t.test(
            "Valid JWT allows logout",
            async () => {
                const result = await request(
                    "/auth/logout",
                    undefined,
                    token
                );

                assert.equal(result.status, 200);
            }
        );

        await t.test(
            "Customer cannot access admin-only route",
            async () => {
                const roleApp = express();

                const authenticate =
                    createAuthenticate(
                        createAuthRepository(prisma),
                        secret
                    );

                roleApp.get(
                    "/admin-test",
                    authenticate,
                    requireRole("ADMIN"),
                    (req, res) => {
                        res.status(200).json({
                            success: true
                        });
                    }
                );

                roleServer = await listen(roleApp);

                const response = await fetch(
                    `http://127.0.0.1:${roleServer.address().port}/admin-test`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                assert.equal(response.status, 403);
            }
        );

        await t.test(
            "Inactive account cannot log in",
            async () => {
                await prisma.user.update({
                    where: { id },
                    data: {
                        isActive: false
                    }
                });

                const result = await request(
                    "/auth/login",
                    { email, password }
                );

                assert.equal(result.status, 401);
            }
        );

        await t.test(
            "Inactive account cannot use previous JWT",
            async () => {
                const result = await request(
                    "/auth/logout",
                    undefined,
                    token
                );

                assert.equal(result.status, 401);
            }
        );

    } finally {
        try {
            await close(roleServer);
            await close(server);

            await prisma.user.deleteMany({
                where: { id }
            });
        } finally {
            await prisma.$disconnect();
        }
    }
});
