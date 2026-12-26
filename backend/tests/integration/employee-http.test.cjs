const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");

const url = new URL(process.env.DATABASE_URL || "");

if (
    url.hostname !== "127.0.0.1" ||
    url.pathname !== "/appointment_booking_test"
) {
    throw new Error("Use the isolated local test database.");
}

const db = require("../../src/config/prisma.cjs");
const { createApp } = require("../../src/app.cjs");

test("Employee REST API integration", async t => {
    const employeeId = randomUUID();
    const secondEmployeeId = randomUUID();
    const customerId = randomUUID();
    const serviceId = randomUUID();

    const appointmentId = randomUUID();
    const otherAppointmentId = randomUUID();
    const completedCaseId = randomUUID();

    const password = "EmployeeTest123!";

    let server;
    let base;
    let employeeToken;
    let customerToken;

    async function request(method, path, body, token) {
        const response = await fetch(
            `${base}${path}`,
            {
                method,
                headers: {
                    "Content-Type": "application/json",
                    ...(token
                        ? {
                            Authorization: `Bearer ${token}`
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

    async function login(id) {
        const result = await request(
            "POST",
            "/auth/login",
            {
                email: `${id}@example.test`,
                password
            }
        );

        assert.equal(result.status, 200);
        assert.ok(result.body.token);

        return result.body.token;
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);

        for (const [id, role] of [
            [employeeId, "EMPLOYEE"],
            [secondEmployeeId, "EMPLOYEE"],
            [customerId, "CUSTOMER"]
        ]) {
            await db.user.create({
                data: {
                    id,
                    name: `Test ${role}`,
                    email: `${id}@example.test`,
                    phone: "0590000000",
                    passwordHash,
                    role,
                    isActive: true
                }
            });
        }

        await db.employee.create({
            data: { id: employeeId }
        });

        await db.employee.create({
            data: { id: secondEmployeeId }
        });

        await db.service.create({
            data: {
                id: serviceId,
                name: "Employee Integration Service",
                durationMinutes: 30
            }
        });

        await db.appointment.createMany({
            data: [
                {
                    id: appointmentId,
                    customerId,
                    employeeId,
                    serviceId,
                    startAt: new Date("2030-01-10T09:00:00Z"),
                    endAt: new Date("2030-01-10T09:30:00Z"),
                    status: "PENDING"
                },
                {
                    id: otherAppointmentId,
                    customerId,
                    employeeId: secondEmployeeId,
                    serviceId,
                    startAt: new Date("2030-01-10T09:00:00Z"),
                    endAt: new Date("2030-01-10T09:30:00Z"),
                    status: "PENDING"
                },
                {
                    id: completedCaseId,
                    customerId,
                    employeeId,
                    serviceId,
                    startAt: new Date(Date.now() - 7200000),
                    endAt: new Date(Date.now() - 5400000),
                    status: "CONFIRMED"
                }
            ]
        });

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

        base = `http://127.0.0.1:${server.address().port}/api/v1`;

        employeeToken = await login(employeeId);
        customerToken = await login(customerId);

        await t.test("Unauthenticated schedule access is rejected", async () => {
            const result = await request(
                "GET",
                "/employee/appointments"
            );

            assert.equal(result.status, 401);
        });

        await t.test("Customer cannot access employee schedule", async () => {
            const result = await request(
                "GET",
                "/employee/appointments",
                undefined,
                customerToken
            );

            assert.equal(result.status, 403);
        });

        await t.test("Employee retrieves only assigned appointments", async () => {
            const result = await request(
                "GET",
                "/employee/appointments",
                undefined,
                employeeToken
            );

            assert.equal(result.status, 200);
            assert.equal(result.body.length, 2);

            assert.ok(result.body.every(
                item => item.employeeId === employeeId
            ));
        });

        await t.test("Other employee appointment cannot be modified", async () => {
            const result = await request(
                "PATCH",
                `/employee/appointments/${otherAppointmentId}/status`,
                { status: "CONFIRMED" },
                employeeToken
            );

            assert.equal(result.status, 403);
        });

        await t.test("Pending appointment cannot be completed directly", async () => {
            const result = await request(
                "PATCH",
                `/employee/appointments/${appointmentId}/status`,
                { status: "COMPLETED" },
                employeeToken
            );

            assert.equal(result.status, 400);
        });

        await t.test("Employee confirms assigned appointment", async () => {
            const result = await request(
                "PATCH",
                `/employee/appointments/${appointmentId}/status`,
                { status: "CONFIRMED" },
                employeeToken
            );

            assert.equal(result.status, 200);

            const stored = await db.appointment.findUnique({
                where: { id: appointmentId }
            });

            assert.equal(stored.status, "CONFIRMED");
        });

        await t.test("Confirmed appointment can be completed", async () => {
            const result = await request(
                "PATCH",
                `/employee/appointments/${completedCaseId}/status`,
                { status: "COMPLETED" },
                employeeToken
            );

            assert.equal(result.status, 200);

            const stored = await db.appointment.findUnique({
                where: { id: completedCaseId }
            });

            assert.equal(stored.status, "COMPLETED");
        });

        await t.test("Inactive employee profile is rejected", async () => {
            await db.employee.update({
                where: { id: employeeId },
                data: { isActive: false }
            });

            const result = await request(
                "GET",
                "/employee/appointments",
                undefined,
                employeeToken
            );

            assert.equal(result.status, 403);
        });

    } finally {
        try {
            if (server) {
                await new Promise(resolve =>
                    server.close(resolve)
                );
            }

            await db.appointment.deleteMany({
                where: { serviceId }
            });

            await db.employee.deleteMany({
                where: {
                    id: {
                        in: [employeeId, secondEmployeeId]
                    }
                }
            });

            await db.service.deleteMany({
                where: { id: serviceId }
            });

            await db.user.deleteMany({
                where: {
                    id: {
                        in: [
                            employeeId,
                            secondEmployeeId,
                            customerId
                        ]
                    }
                }
            });

        } finally {
            await db.$disconnect();
        }
    }
});
