const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");

const prisma = require("../../src/config/prisma.cjs");

const {
    createRepositories
} = require("../../src/repositories/index.cjs");

const {
    createAdminUsersService
} = require("../../src/services/admin-users.service.cjs");

const ADMIN = {
    id: randomUUID(),
    role: "ADMIN",
    isActive: true
};

const ROLLBACK = new Error("TEST_ROLLBACK");

function employeeData() {
    return {
        name: "Integration Employee",
        email: `${randomUUID()}@example.com`,
        phone: "0591234567",
        password: "Password123!"
    };
}

async function withDatabase(callback) {
    try {
        await prisma.$transaction(async tx => {
            const repositories = createRepositories(tx);

            const service = createAdminUsersService({
                repositories,
                transaction: fn => fn(repositories)
            });

            await callback(service, tx);

            throw ROLLBACK;
        }, { timeout: 15000 });
    } catch (error) {
        if (error !== ROLLBACK) {
            throw error;
        }
    }
}

test("DB: Employee creation creates both records", async () => {
    await withDatabase(async (service, tx) => {
        const data = employeeData();

        const result = await service.createEmployee(
            ADMIN,
            data
        );

        const user = await tx.user.findUnique({
            where: { id: result.id }
        });

        const employee = await tx.employee.findUnique({
            where: { id: result.id }
        });

        assert.ok(user);
        assert.ok(employee);
        assert.equal(user.role, "EMPLOYEE");

        assert.equal(
            await bcrypt.compare(
                data.password,
                user.passwordHash
            ),
            true
        );

        assert.equal(result.passwordHash, undefined);
    });
});

test("DB: Admin retrieves users without passwords", async () => {
    await withDatabase(async service => {
        const created = await service.createEmployee(
            ADMIN,
            employeeData()
        );

        const users = await service.getUsers(ADMIN);

        assert.ok(
            users.some(user => user.id === created.id)
        );

        assert.ok(
            users.every(
                user => user.passwordHash === undefined
            )
        );
    });
});

test("DB: Duplicate email is rejected", async () => {
    await withDatabase(async service => {
        const data = employeeData();

        await service.createEmployee(ADMIN, data);

        await assert.rejects(
            service.createEmployee(ADMIN, data),
            { statusCode: 409 }
        );
    });
});

test("DB: Deactivation updates both records", async () => {
    await withDatabase(async (service, tx) => {
        const created = await service.createEmployee(
            ADMIN,
            employeeData()
        );

        await service.updateUser(
            ADMIN,
            created.id,
            { isActive: false }
        );

        const user = await tx.user.findUnique({
            where: { id: created.id }
        });

        const employee = await tx.employee.findUnique({
            where: { id: created.id }
        });

        assert.equal(user.isActive, false);
        assert.equal(employee.isActive, false);
    });
});

test("DB: Reactivation updates both records", async () => {
    await withDatabase(async (service, tx) => {
        const created = await service.createEmployee(
            ADMIN,
            employeeData()
        );

        await service.updateUser(
            ADMIN,
            created.id,
            { isActive: false }
        );

        await service.updateUser(
            ADMIN,
            created.id,
            { isActive: true }
        );

        const user = await tx.user.findUnique({
            where: { id: created.id }
        });

        const employee = await tx.employee.findUnique({
            where: { id: created.id }
        });

        assert.equal(user.isActive, true);
        assert.equal(employee.isActive, true);
    });
});

test("DB: Missing user returns 404", async () => {
    await withDatabase(async service => {
        await assert.rejects(
            service.updateUser(
                ADMIN,
                randomUUID(),
                { isActive: false }
            ),
            { statusCode: 404 }
        );
    });
});

test("DB: Non-admin employee creation is rejected", async () => {
    await withDatabase(async service => {
        await assert.rejects(
            service.createEmployee(
                { role: "CUSTOMER" },
                employeeData()
            ),
            { statusCode: 403 }
        );
    });
});

after(async () => {
    await prisma.$disconnect();
});