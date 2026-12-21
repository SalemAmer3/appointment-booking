const { test, after } = require("node:test");
const assert = require("node:assert/strict");

const prisma = require("../../src/config/prisma.cjs");

const {
    createServiceRepository
} = require("../../src/repositories/service.repository.cjs");

const {
    createServiceManagementService
} = require("../../src/services/service-management.service.cjs");

const ADMIN = {
    id: "test-admin",
    role: "ADMIN",
    isActive: true
};

const CUSTOMER = {
    id: "test-customer",
    role: "CUSTOMER",
    isActive: true
};

const ROLLBACK = new Error("TEST_ROLLBACK");

async function withDatabase(callback) {
    try {
        await prisma.$transaction(async (tx) => {
            const repository = createServiceRepository(tx);

            const service =
                createServiceManagementService(repository);

            await callback(service);

            throw ROLLBACK;
        });
    } catch (error) {
        if (error !== ROLLBACK) {
            throw error;
        }
    }
}

test("DB: Admin creates service", async () => {
    await withDatabase(async (service) => {
        const result = await service.createService(ADMIN, {
            name: "Integration Test Service",
            durationMinutes: 30
        });

        assert.ok(result.id);
        assert.equal(result.durationMinutes, 30);
        assert.equal(result.isActive, true);
    });
});

test("DB: Retrieve service by ID", async () => {
    await withDatabase(async (service) => {
        const created = await service.createService(ADMIN, {
            name: "Read Test Service",
            durationMinutes: 30
        });

        const result = await service.getServiceById(
            created.id
        );

        assert.equal(result.id, created.id);
        assert.equal(result.name, "Read Test Service");
    });
});

test("DB: Retrieve active services", async () => {
    await withDatabase(async (service) => {
        const created = await service.createService(ADMIN, {
            name: "Active Test Service",
            durationMinutes: 30
        });

        const result = await service.getActiveServices();

        assert.ok(
            result.some(item => item.id === created.id)
        );
    });
});

test("DB: Admin updates service", async () => {
    await withDatabase(async (service) => {
        const created = await service.createService(ADMIN, {
            name: "Update Test Service",
            durationMinutes: 30
        });

        const result = await service.updateService(
            ADMIN,
            created.id,
            {
                name: "Updated Service",
                durationMinutes: 45
            }
        );

        assert.equal(result.name, "Updated Service");
        assert.equal(result.durationMinutes, 45);
    });
});

test("DB: Admin deactivates service", async () => {
    await withDatabase(async (service) => {
        const created = await service.createService(ADMIN, {
            name: "Deactivate Test Service",
            durationMinutes: 30
        });

        const result = await service.updateService(
            ADMIN,
            created.id,
            { isActive: false }
        );

        assert.equal(result.isActive, false);

        await assert.rejects(
            service.getServiceById(created.id),
            { statusCode: 404 }
        );
    });
});

test("DB: Inactive services are excluded", async () => {
    await withDatabase(async (service) => {
        const created = await service.createService(ADMIN, {
            name: "Hidden Test Service",
            durationMinutes: 30
        });

        await service.deactivateService(
            ADMIN,
            created.id
        );

        const result = await service.getActiveServices();

        assert.equal(
            result.some(item => item.id === created.id),
            false
        );
    });
});

test("DB: Customer cannot create service", async () => {
    await withDatabase(async (service) => {
        await assert.rejects(
            service.createService(CUSTOMER, {
                name: "Unauthorized Service",
                durationMinutes: 30
            }),
            { statusCode: 403 }
        );
    });
});

test("DB: Invalid duration is rejected", async () => {
    await withDatabase(async (service) => {
        await assert.rejects(
            service.createService(ADMIN, {
                name: "Invalid Service",
                durationMinutes: -10
            }),
            { statusCode: 400 }
        );
    });
});

test("DB: Missing service returns 404", async () => {
    await withDatabase(async (service) => {
        const missingId = require("node:crypto").randomUUID();

        await assert.rejects(
            service.updateService(
                ADMIN,
                missingId,
                { name: "Missing Service" }
            ),
            { statusCode: 404 }
        );
    });
});

test("DB: Admin can reactivate service", async () => {
    await withDatabase(async (service) => {
        const created = await service.createService(ADMIN, {
            name: "Reactivate Test Service",
            durationMinutes: 30
        });

        await service.deactivateService(
            ADMIN,
            created.id
        );

        const result = await service.updateService(
            ADMIN,
            created.id,
            { isActive: true }
        );

        assert.equal(result.isActive, true);

        const retrieved = await service.getServiceById(
            created.id
        );

        assert.equal(retrieved.isActive, true);
    });
});

after(async () => {
    await prisma.$disconnect();
});