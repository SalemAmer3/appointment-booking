
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    createCustomerAppointmentsService
} = require(
    "../../src/services/customer-appointments.service.cjs"
);

const {
    createCustomerAppointmentsController
} = require(
    "../../src/controllers/customer-appointments.controller.cjs"
);

const now = "2026-12-19T12:00:00Z";

function createMockRepository() {
    const appointments = [
        {
            id: "apt-1",
            customerId: "customer-1",
            employeeId: "emp-1",
            serviceId: "svc-1",
            startAt: "2026-12-20T09:00:00Z",
            endAt: "2026-12-20T09:30:00Z",
            status: "PENDING"
        },
        {
            id: "apt-2",
            customerId: "customer-2",
            employeeId: "emp-1",
            serviceId: "svc-1",
            startAt: "2026-12-20T10:00:00Z",
            endAt: "2026-12-20T10:30:00Z",
            status: "CONFIRMED"
        },
        {
            id: "apt-3",
            customerId: "customer-1",
            employeeId: "emp-1",
            serviceId: "svc-1",
            startAt: "2026-12-20T11:00:00Z",
            endAt: "2026-12-20T11:30:00Z",
            status: "CONFIRMED"
        },
        {
            id: "apt-4",
            customerId: "customer-1",
            startAt: "2026-12-18T09:00:00Z",
            status: "COMPLETED"
        },
        {
            id: "apt-5",
            customerId: "customer-1",
            startAt: "2026-12-20T12:00:00Z",
            status: "CANCELLED"
        },
        {
            id: "apt-6",
            customerId: "customer-1",
            startAt: "2026-12-18T09:00:00Z",
            status: "PENDING"
        },
        {
            id: "apt-7",
            customerId: "customer-1",
            startAt: "2026-12-18T10:00:00Z",
            status: "NO_SHOW"
        }
    ];

    return {
        async findByCustomerId(customerId) {
            return appointments.filter(
                appointment =>
                    appointment.customerId === customerId
            );
        },

        async findById(id) {
            return appointments.find(
                appointment => appointment.id === id
            ) || null;
        },

        async cancelIfEligible({
            appointmentId,
            customerId,
            expectedStatus,
            newStatus,
            now
        }) {
            const appointment = appointments.find(
                item =>
                    item.id === appointmentId &&
                    item.customerId === customerId &&
                    item.status === expectedStatus &&
                    new Date(item.startAt) > now
            );

            if (!appointment) {
                return null;
            }

            appointment.status = newStatus;

            return { ...appointment };
        }
    };
}

function setup() {
    const repository = createMockRepository();

    const service =
        createCustomerAppointmentsService(
            repository,
            () => new Date(now)
        );

    const controller =
        createCustomerAppointmentsController(service);

    return {
        repository,
        service,
        controller
    };
}

function createResponse() {
    return {
        statusCode: 200,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };
}

function next(error) {
    throw error;
}

test("Returns only the customer's appointments", async () => {
    const { service } = setup();

    const appointments =
        await service.getMyAppointments({ id: "customer-1", role: "CUSTOMER" });

    assert.equal(appointments.length, 6);

    assert.ok(
        appointments.every(
            item => item.customerId === "customer-1"
        )
    );
});

test("Returns empty list for customer without appointments", async () => {
    const { service } = setup();

    const appointments =
        await service.getMyAppointments({ id: "customer-3", role: "CUSTOMER" });

    assert.deepEqual(appointments, []);
});

test("Rejects unauthenticated appointment listing", async () => {
    const { service } = setup();

    await assert.rejects(
        service.getMyAppointments(null),
        { code: "UNAUTHORIZED", statusCode: 401 }
    );
});

test("Cancels a pending appointment", async () => {
    const { service } = setup();

    const appointment =
        await service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" },
            "apt-1"
        );

    assert.equal(appointment.status, "CANCELLED");
});

test("Cancels a confirmed appointment", async () => {
    const { service } = setup();

    const appointment =
        await service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" },
            "apt-3"
        );

    assert.equal(appointment.status, "CANCELLED");
});

test("Rejects cancellation of another customer's appointment", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, "apt-2"),
        { code: "FORBIDDEN", statusCode: 403 }
    );
});

test("Rejects unknown appointment", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, "unknown"),
        { code: "APPOINTMENT_NOT_FOUND", statusCode: 404 }
    );
});

test("Rejects completed appointment cancellation", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, "apt-4"),
        { code: "INVALID_STATE_TRANSITION" }
    );
});

test("Rejects repeated cancellation", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, "apt-5"),
        { code: "INVALID_STATE_TRANSITION" }
    );
});

test("Rejects cancellation after appointment starts", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, "apt-6"),
        { code: "CANCELLATION_NOT_ALLOWED" }
    );
});

test("Rejects no-show appointment cancellation", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, "apt-7"),
        { code: "INVALID_STATE_TRANSITION" }
    );
});

test("Rejects cancellation without authentication", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment(null, "apt-1"),
        { code: "UNAUTHORIZED" }
    );
});

test("Rejects missing appointment ID", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, null),
        { code: "INVALID_APPOINTMENT_ID" }
    );
});

test("Persists the cancelled status", async () => {
    const { service, repository } = setup();

    await service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" },
        "apt-1"
    );

    const saved =
        await repository.findById("apt-1");

    assert.equal(saved.status, "CANCELLED");
});

test("Rejects cancellation when appointment changes", async () => {
    const { service, repository } = setup();

    repository.cancelIfEligible = async () => null;

    await assert.rejects(
        service.cancelAppointment({ id: "customer-1", role: "CUSTOMER" }, "apt-1"),
        { code: "APPOINTMENT_CHANGED", statusCode: 409 }
    );
});

test("Controller returns customer appointments", async () => {
    const { controller } = setup();

    const req = {
        user: {
            id: "customer-1",
            role: "CUSTOMER"
        }
    };

    const res = createResponse();

    await controller.getMyAppointments(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.length, 6);
});

test("Controller returns 401 without authentication", async () => {
    const { controller } = setup();

    const res = createResponse();

    await controller.getMyAppointments({}, res, next);

    assert.equal(res.statusCode, 401);
});

test("Controller returns 403 for non-customer roles", async () => {
    const { controller } = setup();

    const req = {
        user: {
            id: "employee-1",
            role: "EMPLOYEE"
        }
    };

    const res = createResponse();

    await controller.getMyAppointments(req, res, next);

    assert.equal(res.statusCode, 403);
});

test("Controller successfully cancels appointment", async () => {
    const { controller } = setup();

    const req = {
        user: {
            id: "customer-1",
            role: "CUSTOMER"
        },
        params: {
            id: "apt-1"
        }
    };

    const res = createResponse();

    await controller.cancelAppointment(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.status, "CANCELLED");
});

test("Controller rejects cancellation of another customer's appointment", async () => {
    const { controller } = setup();

    const req = {
        user: {
            id: "customer-1",
            role: "CUSTOMER"
        },
        params: {
            id: "apt-2"
        }
    };

    const res = createResponse();

    await controller.cancelAppointment(req, res, next);

    assert.equal(res.statusCode, 403);
});



test("Service rejects employee appointment listing", async () => {
    const { service } = setup();

    await assert.rejects(
        service.getMyAppointments({
            id: "employee-1",
            role: "EMPLOYEE"
        }),
        { code: "FORBIDDEN", statusCode: 403 }
    );
});

test("Service rejects admin customer cancellation", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment(
            {
                id: "admin-1",
                role: "ADMIN"
            },
            "apt-1"
        ),
        { code: "FORBIDDEN", statusCode: 403 }
    );
});

test("Rejects cancellation exactly at appointment start", async () => {
    const repository = createMockRepository();

    const service = createCustomerAppointmentsService(
        repository,
        () => new Date("2026-12-20T09:00:00Z")
    );

    await assert.rejects(
        service.cancelAppointment(
            {
                id: "customer-1",
                role: "CUSTOMER"
            },
            "apt-1"
        ),
        {
            code: "CANCELLATION_NOT_ALLOWED",
            statusCode: 400
        }
    );
});

test("Rejects cancellation with blank appointment ID", async () => {
    const { service } = setup();

    await assert.rejects(
        service.cancelAppointment(
            {
                id: "customer-1",
                role: "CUSTOMER"
            },
            "   "
        ),
        {
            code: "INVALID_APPOINTMENT_ID",
            statusCode: 400
        }
    );
});

