const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    createAdminUsersService
} = require("../../src/services/admin-users.service.cjs");

const ID = "30000000-0000-4000-8000-000000000001";

const ADMIN = {
    id: "30000000-0000-4000-8000-000000000002",
    role: "ADMIN",
    isActive: true
};

const CUSTOMER = {
    role: "CUSTOMER",
    isActive: true
};

const DATA = {
    name: "Test Employee",
    email: "test@example.com",
    phone: "0591234567",
    password: "Password123!"
};

function setup() {
    let user = {
        id: ID,
        name: "Employee",
        role: "EMPLOYEE",
        isActive: true
    };

    let employee = {
        id: ID,
        isActive: true
    };

    const repositories = {
        users: {
            async findAll() {
                return [user];
            },

            async findById(id) {
                return id === user.id ? user : null;
            },

            async findByEmail(email) {
                return email === "existing@example.com"
                    ? user
                    : null;
            },

            async create(data) {
                assert.equal(
                    data.passwordHash,
                    "hashed-password"
                );

                const { passwordHash, ...safe } = data;

                user = { id: ID, ...safe };

                return user;
            },

            async setActive(id, isActive) {
                user = { ...user, isActive };
                return user;
            }
        },

        employees: {
            async create(data) {
                employee = data;
                return employee;
            },

            async setActive(id, isActive) {
                employee = { ...employee, isActive };
                return employee;
            }
        }
    };

    const service = createAdminUsersService({
        repositories,
        transaction: callback => callback(repositories),
        hashPassword: async () => "hashed-password"
    });

    return {
        service,
        getEmployee: () => employee
    };
}

test("Admin retrieves users", async () => {
    const result = await setup().service.getUsers(ADMIN);
    assert.equal(result.length, 1);
});

test("Unauthenticated access is rejected", async () => {
    await assert.rejects(
        setup().service.getUsers(null),
        { statusCode: 401 }
    );
});

test("Customer cannot retrieve users", async () => {
    await assert.rejects(
        setup().service.getUsers(CUSTOMER),
        { statusCode: 403 }
    );
});

test("Admin creates employee", async () => {
    const { service, getEmployee } = setup();

    const result = await service.createEmployee(
        ADMIN,
        DATA
    );

    assert.equal(result.role, "EMPLOYEE");
    assert.equal(result.id, getEmployee().id);
    assert.equal(result.passwordHash, undefined);
});

test("Duplicate email is rejected", async () => {
    await assert.rejects(
        setup().service.createEmployee(ADMIN, {
            ...DATA,
            email: "existing@example.com"
        }),
        { statusCode: 409 }
    );
});

test("Invalid email is rejected", async () => {
    await assert.rejects(
        setup().service.createEmployee(ADMIN, {
            ...DATA,
            email: "invalid"
        }),
        { statusCode: 400 }
    );
});

test("Short password is rejected", async () => {
    await assert.rejects(
        setup().service.createEmployee(ADMIN, {
            ...DATA,
            password: "123"
        }),
        { statusCode: 400 }
    );
});

test("Missing name is rejected", async () => {
    await assert.rejects(
        setup().service.createEmployee(ADMIN, {
            ...DATA,
            name: ""
        }),
        { statusCode: 400 }
    );
});

test("Customer cannot create employee", async () => {
    await assert.rejects(
        setup().service.createEmployee(CUSTOMER, DATA),
        { statusCode: 403 }
    );
});

test("Admin deactivates user and employee", async () => {
    const { service, getEmployee } = setup();

    const result = await service.updateUser(
        ADMIN,
        ID,
        { isActive: false }
    );

    assert.equal(result.isActive, false);
    assert.equal(getEmployee().isActive, false);
});

test("Admin reactivates user and employee", async () => {
    const { service, getEmployee } = setup();

    await service.updateUser(
        ADMIN,
        ID,
        { isActive: false }
    );

    const result = await service.updateUser(
        ADMIN,
        ID,
        { isActive: true }
    );

    assert.equal(result.isActive, true);
    assert.equal(getEmployee().isActive, true);
});

test("Invalid active status is rejected", async () => {
    await assert.rejects(
        setup().service.updateUser(
            ADMIN,
            ID,
            { isActive: "false" }
        ),
        { statusCode: 400 }
    );
});

test("Missing user returns 404", async () => {
    await assert.rejects(
        setup().service.updateUser(
            ADMIN,
            "30000000-0000-4000-8000-000000000099",
            { isActive: false }
        ),
        { statusCode: 404 }
    );
});

test("Admin cannot deactivate own account", async () => {
    await assert.rejects(
        setup().service.updateUser(
            ADMIN,
            ADMIN.id,
            { isActive: false }
        ),
        { statusCode: 400 }
    );
});

test("Inactive admin is rejected", async () => {
    await assert.rejects(
        setup().service.getUsers({
            ...ADMIN,
            isActive: false
        }),
        { statusCode: 403 }
    );
});

test("Customer cannot update user", async () => {
    await assert.rejects(
        setup().service.updateUser(
            CUSTOMER,
            ID,
            { isActive: false }
        ),
        { statusCode: 403 }
    );
});

test("Role injection is rejected", async () => {
    await assert.rejects(
        setup().service.createEmployee(ADMIN, {
            ...DATA,
            role: "ADMIN"
        }),
        { statusCode: 400 }
    );
});