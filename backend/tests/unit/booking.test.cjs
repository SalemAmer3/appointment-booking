
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    validateBooking
} = require("../../src/services/booking.service.cjs");

const input = {
    service: {
        id: "svc-1",
        durationMinutes: 30,
        isActive: true
    },
    employee: {
        id: "emp-1",
        isActive: true
    },
    startAt: "2026-12-20T09:00:00Z",
    workingPeriod: {
        start: "2026-12-20T09:00:00Z",
        end: "2026-12-20T17:00:00Z"
    },
    appointments: [],
    now: "2026-12-19T12:00:00Z"
};

const existingAppointment = {
    employeeId: "emp-1",
    startAt: "2026-12-20T09:00:00Z",
    endAt: "2026-12-20T09:30:00Z",
    status: "CONFIRMED"
};

test("Creates a valid pending booking", () => {
    const result = validateBooking(input);

    assert.equal(result.status, "PENDING");
    assert.equal(result.employeeId, "emp-1");
    assert.equal(result.serviceId, "svc-1");
});

test("Calculates appointment end time", () => {
    const result = validateBooking(input);

    assert.equal(
        result.endAt,
        "2026-12-20T09:30:00.000Z"
    );
});

test("Rejects inactive services", () => {
    assert.throws(() => validateBooking({
        ...input,
        service: {
            ...input.service,
            isActive: false
        }
    }), { code: "INVALID_SERVICE" });
});

test("Rejects inactive employees", () => {
    assert.throws(() => validateBooking({
        ...input,
        employee: {
            ...input.employee,
            isActive: false
        }
    }), { code: "INVALID_EMPLOYEE" });
});

test("Rejects past appointments", () => {
    assert.throws(() => validateBooking({
        ...input,
        startAt: "2026-12-18T09:00:00Z"
    }), { code: "INVALID_DATE" });
});

test("Rejects invalid dates", () => {
    assert.throws(() => validateBooking({
        ...input,
        startAt: "invalid-date"
    }), { code: "INVALID_DATE" });
});

test("Rejects bookings before working hours", () => {
    assert.throws(() => validateBooking({
        ...input,
        startAt: "2026-12-20T08:30:00Z"
    }), { code: "OUTSIDE_WORKING_HOURS" });
});

test("Rejects bookings exceeding working hours", () => {
    assert.throws(() => validateBooking({
        ...input,
        startAt: "2026-12-20T16:45:00Z"
    }), { code: "OUTSIDE_WORKING_HOURS" });
});

test("Rejects overlapping appointments", () => {
    assert.throws(() => validateBooking({
        ...input,
        appointments: [existingAppointment]
    }), {
        code: "SLOT_UNAVAILABLE",
        statusCode: 409
    });
});

test("Allows adjacent appointments", () => {
    const result = validateBooking({
        ...input,
        startAt: "2026-12-20T09:30:00Z",
        appointments: [existingAppointment]
    });

    assert.equal(result.status, "PENDING");
});

test("Allows slots released by cancellation", () => {
    const result = validateBooking({
        ...input,
        appointments: [{
            ...existingAppointment,
            status: "CANCELLED"
        }]
    });

    assert.equal(result.status, "PENDING");
});

test("Allows simultaneous bookings for different employees", () => {
    const result = validateBooking({
        ...input,
        appointments: [{
            ...existingAppointment,
            employeeId: "emp-2"
        }]
    });

    assert.equal(result.status, "PENDING");
});

test("Rejects invalid service duration", () => {
    assert.throws(() => validateBooking({
        ...input,
        service: {
            ...input.service,
            durationMinutes: 0
        }
    }), { code: "INVALID_DURATION" });
});

test("Rejects start times outside the slot grid", () => {
    assert.throws(() => validateBooking({
        ...input,
        startAt: "2026-12-20T09:15:00Z"
    }), { code: "INVALID_SLOT" });
});

test("Rejects dates without timezone", () => {
    assert.throws(() => validateBooking({
        ...input,
        startAt: "2026-12-20T09:00:00"
    }), { code: "INVALID_DATE" });
});
