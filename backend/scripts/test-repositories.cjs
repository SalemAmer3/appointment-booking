const assert = require("node:assert/strict");

const prisma = require("../src/config/prisma.cjs");

const {
    createRepositories
} = require("../src/repositories/index.cjs");

const repositories = createRepositories(prisma);

async function main() {
    console.log("Testing repositories...");

    const users = await repositories.users.findAll();

    assert.ok(users.length >= 5);

    assert.ok(
        users.every(user => !("passwordHash" in user))
    );

    console.log("PASS: User Repository");

    const admin = await repositories.users.findByEmail(
        "admin@example.com"
    );

    assert.equal(admin.role, "ADMIN");
    assert.ok(admin.passwordHash);

    console.log("PASS: Authentication lookup");

    const employees =
        await repositories.employees.findActiveEmployees();

    assert.ok(employees.length >= 2);

    console.log("PASS: Employee Repository");

    const services =
        await repositories.services.findActiveServices();

    assert.ok(services.length >= 3);

    console.log("PASS: Service Repository");

    const appointments =
        await repositories.appointments.findAll();

    assert.ok(appointments.length >= 2);

    console.log("PASS: Appointment Repository");

    const appointment = appointments.find(
        item => item.status !== "CANCELLED"
    );

    assert.ok(appointment);

    const customerAppointments =
        await repositories.appointments.findByCustomerId(
            appointment.customerId
        );

    assert.ok(
        customerAppointments.some(
            item => item.id === appointment.id
        )
    );

    console.log("PASS: Customer appointments");

    const employeeAppointments =
        await repositories.appointments.findByEmployeeId(
            appointment.employeeId
        );

    assert.ok(
        employeeAppointments.some(
            item => item.id === appointment.id
        )
    );

    console.log("PASS: Employee appointments");

    const overlapping =
        await repositories.appointments.findAppointments(
            appointment.employeeId,
            appointment.startAt,
            appointment.endAt
        );

    assert.ok(
        overlapping.some(
            item => item.id === appointment.id
        )
    );

    console.log("PASS: Appointment overlap query");

    console.log("All 8 repository checks passed!");
}

main()
    .catch(error => {
        console.error("Repository test failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });