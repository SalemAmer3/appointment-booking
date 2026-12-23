
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    hasOverlap,
    generateAvailableSlots
} = require("../../src/services/availability.service.cjs");

const baseInput = {
    employeeId: "emp-1",
    workingStart: "2026-12-06T09:00:00+02:00",
    workingEnd: "2026-12-06T11:00:00+02:00",
    durationMinutes: 30,
    appointments: [],
    now: "2026-12-05T12:00:00+02:00"
};

const appointment = {
    employeeId: "emp-1",
    startAt: "2026-12-06T09:30:00+02:00",
    endAt: "2026-12-06T10:00:00+02:00",
    status: "CONFIRMED"
};

test("Detects overlapping intervals", () => {
    assert.equal(hasOverlap(10, 30, 20, 40), true);
});

test("Allows adjacent intervals", () => {
    assert.equal(hasOverlap(10, 20, 20, 30), false);
});

test("Generates four available slots", () => {
    const slots = generateAvailableSlots(baseInput);
    assert.equal(slots.length, 4);
    assert.equal(slots[0].employeeId, "emp-1");
    assert.equal(
        slots[0].startAt,
        "2026-12-06T07:00:00.000Z"
    );
});

test("Excludes booked slots", () => {
    const slots = generateAvailableSlots({
        ...baseInput,
        appointments: [appointment]
    });

    assert.equal(slots.length, 3);
    assert.equal(
        slots.some(slot =>
            slot.startAt === "2026-12-06T07:30:00.000Z"
        ),
        false
    );
});

test("Cancelled appointments do not block slots", () => {
    const slots = generateAvailableSlots({
        ...baseInput,
        appointments: [{
            ...appointment,
            status: "CANCELLED"
        }]
    });

    assert.equal(slots.length, 4);
});

test("Other employees do not block slots", () => {
    const slots = generateAvailableSlots({
        ...baseInput,
        appointments: [{
            ...appointment,
            employeeId: "emp-2"
        }]
    });

    assert.equal(slots.length, 4);
});

test("Rejects invalid service duration", () => {
    assert.throws(() => {
        generateAvailableSlots({
            ...baseInput,
            durationMinutes: 0
        });
    }, /Invalid service duration/);
});

test("Rejects invalid working period", () => {
    assert.throws(() => {
        generateAvailableSlots({
            ...baseInput,
            workingEnd: "invalid-date"
        });
    }, /Invalid working period/);
});

test("Excludes past slots", () => {
    const slots = generateAvailableSlots({
        ...baseInput,
        now: "2026-12-06T09:15:00+02:00"
    });

    assert.equal(slots.length, 3);
});

test("Does not exceed working hours", () => {
    const slots = generateAvailableSlots({
        ...baseInput,
        durationMinutes: 45
    });

    assert.equal(slots.length, 2);
});
