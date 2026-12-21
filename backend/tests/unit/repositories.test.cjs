const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    createUserRepository,
    createEmployeeRepository,
    createServiceRepository,
    createAppointmentRepository
} = require("../../src/repositories/index.cjs");

test("User repository creates a user without exposing password", async () => {
    const db = {
        user: {
            create: async (args) => {
                assert.equal(args.data.email, "test@example.com");
                assert.equal(args.select.passwordHash, undefined);
                return { id: "u1", email: args.data.email };
            }
        }
    };

    const repository = createUserRepository(db);

    const user = await repository.create({
        email: "test@example.com",
        passwordHash: "hashed-password"
    });

    assert.equal(user.id, "u1");
    assert.equal(user.passwordHash, undefined);
});

test("User repository updates active status", async () => {
    const db = {
        user: {
            update: async (args) => {
                assert.equal(args.where.id, "u1");
                assert.equal(args.data.isActive, false);
                return { id: "u1", isActive: false };
            }
        }
    };

    const repository = createUserRepository(db);
    const result = await repository.setActive("u1", false);

    assert.equal(result.isActive, false);
});

test("Employee repository filters active employees", async () => {
    const db = {
        employee: {
            findMany: async (args) => {
                assert.equal(args.where.isActive, true);
                assert.equal(args.where.user.isActive, true);
                assert.equal(args.where.user.role, "EMPLOYEE");
                return [{ id: "e1", isActive: true }];
            }
        }
    };

    const repository = createEmployeeRepository(db);
    const result = await repository.findActiveEmployees();

    assert.equal(result.length, 1);
});

test("Service repository creates a service", async () => {
    const db = {
        service: {
            create: async ({ data }) => ({
                id: "s1",
                ...data
            })
        }
    };

    const repository = createServiceRepository(db);

    const result = await repository.create({
        name: "Consultation",
        durationMinutes: 30
    });

    assert.equal(result.id, "s1");
    assert.equal(result.durationMinutes, 30);
});

test("Service repository updates service data", async () => {
    const db = {
        service: {
            update: async ({ where, data }) => ({
                id: where.id,
                ...data
            })
        }
    };

    const repository = createServiceRepository(db);

    const result = await repository.update("s1", {
        durationMinutes: 45
    });

    assert.equal(result.durationMinutes, 45);
});

test("Service repository supports soft deletion", async () => {
    const db = {
        service: {
            update: async ({ where, data }) => ({
                id: where.id,
                ...data
            })
        }
    };

    const repository = createServiceRepository(db);
    const result = await repository.deactivate("s1");

    assert.equal(result.isActive, false);
});

test("Appointment overlap query excludes cancelled appointments", async () => {
    const start = new Date("2030-01-01T09:00:00Z");
    const end = new Date("2030-01-01T10:00:00Z");

    const db = {
        appointment: {
            findMany: async ({ where }) => {
                assert.equal(where.employeeId, "e1");
                assert.equal(where.status.not, "CANCELLED");
                assert.deepEqual(where.startAt.lt, end);
                assert.deepEqual(where.endAt.gt, start);
                return [];
            }
        }
    };

    const repository = createAppointmentRepository(db);

    await repository.findAppointments("e1", start, end);
});

test("Appointment status update uses expected status", async () => {
    const db = {
        appointment: {
            updateManyAndReturn: async ({ where, data }) => {
                assert.equal(where.id, "a1");
                assert.equal(where.status, "PENDING");
                assert.equal(data.status, "CONFIRMED");

                return [{
                    id: "a1",
                    status: "CONFIRMED"
                }];
            }
        }
    };

    const repository = createAppointmentRepository(db);

    const result = await repository.updateStatusIfCurrent({
        appointmentId: "a1",
        expectedStatus: "PENDING",
        newStatus: "CONFIRMED"
    });

    assert.equal(result.status, "CONFIRMED");
});

test("Appointment update returns null when status has changed", async () => {
    const db = {
        appointment: {
            updateManyAndReturn: async () => []
        }
    };

    const repository = createAppointmentRepository(db);

    const result = await repository.updateStatusIfCurrent({
        appointmentId: "a1",
        expectedStatus: "PENDING",
        newStatus: "CONFIRMED"
    });

    assert.equal(result, null);
});

test("Cancellation checks ownership, status and future start time", async () => {
    const now = new Date("2030-01-01T08:00:00Z");

    const db = {
        appointment: {
            updateManyAndReturn: async ({ where, data }) => {
                assert.equal(where.id, "a1");
                assert.equal(where.customerId, "c1");
                assert.equal(where.status, "PENDING");
                assert.deepEqual(where.startAt.gt, now);
                assert.equal(data.status, "CANCELLED");

                return [{
                    id: "a1",
                    status: "CANCELLED"
                }];
            }
        }
    };

    const repository = createAppointmentRepository(db);

    const result = await repository.cancelIfEligible({
        appointmentId: "a1",
        customerId: "c1",
        expectedStatus: "PENDING",
        newStatus: "CANCELLED",
        now
    });

    assert.equal(result.status, "CANCELLED");
});

test("Cancellation returns null when appointment is not eligible", async () => {
    const db = {
        appointment: {
            updateManyAndReturn: async () => []
        }
    };

    const repository = createAppointmentRepository(db);

    const result = await repository.cancelIfEligible({
        appointmentId: "a1",
        customerId: "c1",
        expectedStatus: "PENDING",
        newStatus: "CANCELLED",
        now: new Date()
    });

    assert.equal(result, null);
});