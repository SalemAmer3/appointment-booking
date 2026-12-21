const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    createServiceManagementService
} = require("../../src/services/service-management.service.cjs");

const ID = "10000000-0000-4000-8000-000000000001";

const ADMIN = {
    id: "admin1",
    role: "ADMIN",
    isActive: true
};

const CUSTOMER = {
    id: "customer1",
    role: "CUSTOMER",
    isActive: true
};

const VALID_DATA = {
    name: "Consultation",
    durationMinutes: 30
};

function setup() {
    let record = {
        id: ID,
        ...VALID_DATA,
        isActive: true
    };

    const repository = {
        async findActiveServices() {
            return record.isActive ? [record] : [];
        },

        async findById(id) {
            return id === record.id ? record : null;
        },

        async create(data) {
            record = { id: ID, ...data };
            return record;
        },

        async update(id, data) {
            if (id !== record.id) {
                throw Object.assign(
                    new Error("Not found"),
                    { code: "P2025" }
                );
            }

            record = { ...record, ...data };
            return record;
        },

        async deactivate(id) {
            return this.update(id, { isActive: false });
        }
    };

    return createServiceManagementService(repository);
}

test("Retrieve active services", async () => {
    const result = await setup().getActiveServices();
    assert.equal(result.length, 1);
});

test("Retrieve service by ID", async () => {
    const result = await setup().getServiceById(ID);
    assert.equal(result.id, ID);
});

test("Reject invalid service ID", async () => {
    await assert.rejects(
        setup().getServiceById("invalid"),
        { statusCode: 400 }
    );
});

test("Return 404 for missing service", async () => {
    await assert.rejects(
        setup().getServiceById(
            "10000000-0000-4000-8000-000000000099"
        ),
        { statusCode: 404 }
    );
});

test("Admin can create service", async () => {
    const result = await setup().createService(
        ADMIN,
        VALID_DATA
    );

    assert.equal(result.name, "Consultation");
    assert.equal(result.isActive, true);
});

test("Reject missing service name", async () => {
    await assert.rejects(
        setup().createService(ADMIN, {
            durationMinutes: 30
        }),
        { statusCode: 400 }
    );
});

test("Reject empty service name", async () => {
    await assert.rejects(
        setup().createService(ADMIN, {
            name: "   ",
            durationMinutes: 30
        }),
        { statusCode: 400 }
    );
});

test("Reject zero duration", async () => {
    await assert.rejects(
        setup().createService(ADMIN, {
            name: "Test",
            durationMinutes: 0
        }),
        { statusCode: 400 }
    );
});

test("Reject negative duration", async () => {
    await assert.rejects(
        setup().createService(ADMIN, {
            name: "Test",
            durationMinutes: -10
        }),
        { statusCode: 400 }
    );
});

test("Reject decimal duration", async () => {
    await assert.rejects(
        setup().createService(ADMIN, {
            name: "Test",
            durationMinutes: 2.5
        }),
        { statusCode: 400 }
    );
});

test("Reject unauthenticated creation", async () => {
    await assert.rejects(
        setup().createService(null, VALID_DATA),
        { statusCode: 401 }
    );
});

test("Reject customer creation", async () => {
    await assert.rejects(
        setup().createService(CUSTOMER, VALID_DATA),
        { statusCode: 403 }
    );
});

test("Admin can update service", async () => {
    const result = await setup().updateService(
        ADMIN,
        ID,
        { durationMinutes: 45 }
    );

    assert.equal(result.durationMinutes, 45);
});

test("Reject empty update", async () => {
    await assert.rejects(
        setup().updateService(ADMIN, ID, {}),
        { statusCode: 400 }
    );
});

test("Reject invalid isActive value", async () => {
    await assert.rejects(
        setup().updateService(ADMIN, ID, {
            isActive: "false"
        }),
        { statusCode: 400 }
    );
});

test("Reject unknown fields", async () => {
    await assert.rejects(
        setup().updateService(ADMIN, ID, {
            unknown: true
        }),
        { statusCode: 400 }
    );
});

test("Admin can deactivate service", async () => {
    const result = await setup().deactivateService(
        ADMIN,
        ID
    );

    assert.equal(result.isActive, false);
});

test("Inactive services are hidden", async () => {
    const service = setup();

    await service.deactivateService(ADMIN, ID);

    const result = await service.getActiveServices();

    assert.equal(result.length, 0);

    await assert.rejects(
        service.getServiceById(ID),
        { statusCode: 404 }
    );
});

test("Customer cannot update service", async () => {
    await assert.rejects(
        setup().updateService(CUSTOMER, ID, {
            name: "Changed"
        }),
        { statusCode: 403 }
    );
});

test("Customer cannot deactivate service", async () => {
    await assert.rejects(
        setup().deactivateService(CUSTOMER, ID),
        { statusCode: 403 }
    );
});

test("Admin can deactivate through PATCH", async () => {
    const result = await setup().updateService(
        ADMIN,
        ID,
        { isActive: false }
    );

    assert.equal(result.isActive, false);
});

test("Inactive admin cannot create service", async () => {
    await assert.rejects(
        setup().createService(
            { ...ADMIN, isActive: false },
            VALID_DATA
        ),
        { statusCode: 403 }
    );
});

test("Updating missing service returns 404", async () => {
    await assert.rejects(
        setup().updateService(
            ADMIN,
            "10000000-0000-4000-8000-000000000099",
            { name: "Changed" }
        ),
        { statusCode: 404 }
    );
});