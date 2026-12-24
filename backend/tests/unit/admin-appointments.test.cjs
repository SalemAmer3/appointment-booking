const test = require("node:test");
const assert = require("node:assert/strict");

const {
    createAdminAppointmentsService
} = require("../../src/services/admin-appointments.service.cjs");

const ADMIN = {
    id: "admin-1",
    role: "ADMIN"
};

const CUSTOMER = {
    id: "customer-1",
    role: "CUSTOMER"
};

const ID = "11111111-1111-4111-8111-111111111111";
const EMPLOYEE = "22222222-2222-4222-8222-222222222222";
const CUSTOMER_ID = "33333333-3333-4333-8333-333333333333";
const SERVICE = "44444444-4444-4444-8444-444444444444";
const NEW_EMPLOYEE = "55555555-5555-4555-8555-555555555555";

function setup(overrides = {}, changes = {}) {
    const appointment = {
        id: ID,
        employeeId: EMPLOYEE,
        customerId: CUSTOMER_ID,
        serviceId: SERVICE,
        startAt: new Date("2030-01-10T09:00:00Z"),
        endAt: new Date("2030-01-10T09:30:00Z"),
        status: "PENDING",
        notes: null,
        ...changes
    };

    let receivedFilters;

    const repository = {
        async findAll(filters) {
            receivedFilters = filters;
            return [appointment];
        },

        async findById() {
            return appointment;
        },

        async isActiveEmployee() {
            return true;
        },

        async findServiceById() {
            return {
                isActive: true,
                durationMinutes: 30
            };
        },

        async findConflict() {
            return null;
        },

        async updateIfUnchanged(current, data) {
            return {
                ...current,
                ...data
            };
        },

        ...overrides
    };

    return {
        service: createAdminAppointmentsService(
            repository,
            {
                clock: () =>
                    new Date("2030-01-01T00:00:00Z"),

                getWorkingPeriod: async (employeeId, date) => ({
                    start: `${date}T08:00:00Z`,
                    end: `${date}T16:00:00Z`
                })
            }
        ),

        getFilters: () => receivedFilters
    };
}

test("Admin can list appointments", async () => {
    const { service } = setup();

    const result = await service.getAppointments(ADMIN);

    assert.equal(result.length, 1);
    assert.equal(result[0].appointmentId, ID);
});

test("Unauthenticated user is rejected", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.getAppointments(null),
        { statusCode: 401 }
    );
});

test("Customer cannot list admin appointments", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.getAppointments(CUSTOMER),
        { statusCode: 403 }
    );
});

test("Filters by status, employee and customer", async () => {
    const { service, getFilters } = setup();

    await service.getAppointments(ADMIN, {
        status: "PENDING",
        employeeId: EMPLOYEE,
        customerId: CUSTOMER_ID
    });

    assert.deepEqual(getFilters(), {
        status: "PENDING",
        employeeId: EMPLOYEE,
        customerId: CUSTOMER_ID
    });
});

test("Filters by date", async () => {
    const { service, getFilters } = setup();

    await service.getAppointments(ADMIN, {
        date: "2030-01-10"
    });

    assert.equal(
        getFilters().startAt.gte.toISOString(),
        "2030-01-10T00:00:00.000Z"
    );
});

test("Rejects impossible calendar date", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.getAppointments(ADMIN, {
            date: "2030-02-30"
        }),
        { statusCode: 400 }
    );
});

test("Rejects invalid status filter", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.getAppointments(ADMIN, {
            status: "UNKNOWN"
        }),
        { statusCode: 400 }
    );
});

test("Rejects invalid identifier", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            "invalid",
            { notes: "Test" }
        ),
        { statusCode: 400 }
    );
});

test("Admin can confirm a pending appointment", async () => {
    const { service } = setup();

    const result = await service.updateAppointment(
        ADMIN,
        ID,
        { status: "CONFIRMED" }
    );

    assert.equal(result.status, "CONFIRMED");
});

test("Rejects invalid state transition", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { status: "COMPLETED" }
        ),
        { statusCode: 400 }
    );
});

test("Admin can update appointment notes", async () => {
    const { service } = setup();

    const result = await service.updateAppointment(
        ADMIN,
        ID,
        { notes: "Updated by admin" }
    );

    assert.equal(result.notes, "Updated by admin");
});

test("Rejects updating unknown fields", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { customerId: CUSTOMER_ID }
        ),
        { statusCode: 400 }
    );
});

test("Admin can reassign an appointment", async () => {
    const { service } = setup();

    const result = await service.updateAppointment(
        ADMIN,
        ID,
        { employeeId: NEW_EMPLOYEE }
    );

    assert.equal(result.employeeId, NEW_EMPLOYEE);
});

test("Admin can reschedule an appointment", async () => {
    const { service } = setup();

    const result = await service.updateAppointment(
        ADMIN,
        ID,
        { startAt: "2030-01-10T11:00:00Z" }
    );

    assert.equal(
        result.endAt.toISOString(),
        "2030-01-10T11:30:00.000Z"
    );
});

test("Conflicting appointments are rejected", async () => {
    const { service } = setup({
        async findConflict() {
            return { id: "conflicting-appointment" };
        }
    });

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { startAt: "2030-01-10T11:00:00Z" }
        ),
        { statusCode: 409 }
    );
});

test("Appointments outside working hours are rejected", async () => {
    const { service } = setup();

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { startAt: "2030-01-10T20:00:00Z" }
        ),
        { statusCode: 400 }
    );
});

test("Inactive employees cannot be assigned", async () => {
    const { service } = setup({
        async isActiveEmployee() {
            return false;
        }
    });

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { employeeId: NEW_EMPLOYEE }
        ),
        { statusCode: 404 }
    );
});

test("Missing appointments return 404", async () => {
    const { service } = setup({
        async findById() {
            return null;
        }
    });

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { notes: "Test" }
        ),
        { statusCode: 404 }
    );
});

test("Concurrent changes return 409", async () => {
    const { service } = setup({
        async updateIfUnchanged() {
            return null;
        }
    });

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { notes: "Test" }
        ),
        { statusCode: 409 }
    );
});

test("Cancelled appointments cannot be rescheduled", async () => {
    const { service } = setup({}, {
        status: "CANCELLED"
    });

    await assert.rejects(
        () => service.updateAppointment(
            ADMIN,
            ID,
            { startAt: "2030-01-10T11:00:00Z" }
        ),
        { statusCode: 400 }
    );
});