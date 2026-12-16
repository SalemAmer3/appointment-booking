
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    createAvailabilityController
} = require("../../src/controllers/availability.controller.cjs");

const {
    createMockRepository
} = require("../mocks/availability.repository.cjs");

const futureDate = "2099-01-04";

async function executeController(query, repository) {
    const req = { query };

    const res = {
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

    const controller = createAvailabilityController(
        repository || createMockRepository()
    );

    await controller(req, res, error => {
        throw error;
    });

    return res;
}

test("Returns available appointment slots", async () => {
    const res = await executeController({
        serviceId: "svc-1",
        date: futureDate
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.serviceId, "svc-1");
    assert.equal(res.body.date, futureDate);
    assert.equal(res.body.slots.length, 7);
});

test("Rejects missing serviceId", async () => {
    const res = await executeController({
        date: futureDate
    });

    assert.equal(res.statusCode, 400);
});

test("Rejects invalid date", async () => {
    const res = await executeController({
        serviceId: "svc-1",
        date: "invalid-date"
    });

    assert.equal(res.statusCode, 400);
});

test("Rejects impossible calendar date", async () => {
    const res = await executeController({
        serviceId: "svc-1",
        date: "2099-02-30"
    });

    assert.equal(res.statusCode, 400);
});

test("Returns 404 for unknown service", async () => {
    const res = await executeController({
        serviceId: "unknown",
        date: futureDate
    });

    assert.equal(res.statusCode, 404);
});

test("Returns 404 for inactive service", async () => {
    const res = await executeController({
        serviceId: "svc-2",
        date: futureDate
    });

    assert.equal(res.statusCode, 404);
});

test("Does not return inactive employees", async () => {
    const res = await executeController({
        serviceId: "svc-1",
        date: futureDate
    });

    assert.equal(
        res.body.slots.some(
            slot => slot.employeeId === "emp-3"
        ),
        false
    );
});

test("Excludes conflicting appointments", async () => {
    const res = await executeController({
        serviceId: "svc-1",
        date: futureDate
    });

    const conflictingSlot = res.body.slots.some(
        slot =>
            slot.employeeId === "emp-1" &&
            slot.startAt === `${futureDate}T09:30:00.000Z`
    );

    assert.equal(conflictingSlot, false);
});

test("Returns empty slots on non-working days", async () => {
    const repository = createMockRepository();

    repository.getWorkingPeriod = async () => null;

    const res = await executeController({
        serviceId: "svc-1",
        date: futureDate
    }, repository);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.slots, []);
});

test("Forwards repository errors", async () => {
    const repository = createMockRepository();

    repository.findServiceById = async () => {
        throw new Error("Database error");
    };

    await assert.rejects(
        executeController({
            serviceId: "svc-1",
            date: futureDate
        }, repository),
        /Database error/
    );
});
