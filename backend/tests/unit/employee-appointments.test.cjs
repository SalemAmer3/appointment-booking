const test = require("node:test");
const assert = require("node:assert/strict");

const {
    createEmployeeAppointmentsService
} = require("../../src/services/employee-appointments.service.cjs");

const employeeId =
    "11111111-1111-4111-8111-111111111111";

const appointmentId =
    "22222222-2222-4222-8222-222222222222";

const employee = {
    id: employeeId,
    role: "EMPLOYEE"
};

function setup(overrides = {}, changes = {}) {
    const appointment = {
        id: appointmentId,
        employeeId,
        status: "PENDING",
        ...changes
    };

    const repository = {
        async isActiveEmployee() {
            return true;
        },

        async findByEmployeeId(id) {
            assert.equal(id, employeeId);
            return [appointment];
        },

        async findById() {
            return appointment;
        },

        async updateStatusIfAssigned({
            newStatus,
            expectedStatus,
            employeeId: assignedEmployee
        }) {
            assert.equal(assignedEmployee, employeeId);
            assert.equal(expectedStatus, appointment.status);

            return {
                ...appointment,
                status: newStatus
            };
        },

        ...overrides
    };

    return createEmployeeAppointmentsService(
        repository
    );
}

test("Employee can retrieve assigned appointments", async () => {
    const service = setup();

    const result =
        await service.getAppointments(employee);

    assert.equal(result.length, 1);
    assert.equal(result[0].employeeId, employeeId);
});

test("Unauthenticated access returns 401", async () => {
    const service = setup();

    await assert.rejects(
        () => service.getAppointments(null),
        { statusCode: 401 }
    );
});

test("Customer cannot access employee appointments", async () => {
    const service = setup();

    await assert.rejects(
        () => service.getAppointments({
            id: employeeId,
            role: "CUSTOMER"
        }),
        { statusCode: 403 }
    );
});

test("Inactive employee is rejected", async () => {
    const service = setup({
        async isActiveEmployee() {
            return false;
        }
    });

    await assert.rejects(
        () => service.getAppointments(employee),
        { statusCode: 403 }
    );
});

test("Employee can confirm a pending appointment", async () => {
    const service = setup();

    const result = await service.updateStatus(
        employee,
        appointmentId,
        "CONFIRMED"
    );

    assert.equal(result.status, "CONFIRMED");
});

test("Confirmed appointment can be completed", async () => {
    const service = setup({}, {
        status: "CONFIRMED"
    });

    const result = await service.updateStatus(
        employee,
        appointmentId,
        "COMPLETED"
    );

    assert.equal(result.status, "COMPLETED");
});

test("Pending appointment cannot be completed directly", async () => {
    const service = setup();

    await assert.rejects(
        () => service.updateStatus(
            employee,
            appointmentId,
            "COMPLETED"
        ),
        { statusCode: 400 }
    );
});

test("Employee cannot update another employee's appointment", async () => {
    const service = setup({}, {
        employeeId: "other-employee"
    });

    await assert.rejects(
        () => service.updateStatus(
            employee,
            appointmentId,
            "CONFIRMED"
        ),
        { statusCode: 403 }
    );
});

test("Invalid appointment ID is rejected", async () => {
    const service = setup();

    await assert.rejects(
        () => service.updateStatus(
            employee,
            "invalid",
            "CONFIRMED"
        ),
        { statusCode: 400 }
    );
});

test("Missing appointment returns 404", async () => {
    const service = setup({
        async findById() {
            return null;
        }
    });

    await assert.rejects(
        () => service.updateStatus(
            employee,
            appointmentId,
            "CONFIRMED"
        ),
        { statusCode: 404 }
    );
});

test("Concurrent changes return 409", async () => {
    const service = setup({
        async updateStatusIfAssigned() {
            return null;
        }
    });

    await assert.rejects(
        () => service.updateStatus(
            employee,
            appointmentId,
            "CONFIRMED"
        ),
        { statusCode: 409 }
    );
});

test("Admin cannot read or change employee appointments", async () => {
    const admin = { ...employee, role: "ADMIN" };
    const service = setup();
    await assert.rejects(service.getAppointments(admin), { statusCode: 403 });
    await assert.rejects(service.updateStatus(admin, appointmentId, "CONFIRMED"), { statusCode: 403 });
});
