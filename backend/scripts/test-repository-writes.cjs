const assert = require("node:assert/strict");
const prisma = require("../src/config/prisma.cjs");

const {
    createRepositories
} = require("../src/repositories/index.cjs");

const ROLLBACK = new Error("TEST_ROLLBACK");

async function main() {
    try {
        await prisma.$transaction(async (tx) => {
            const repositories = createRepositories(tx);

            // Test service creation
            const service = await repositories.services.create({
                name: "Temporary Test Service",
                durationMinutes: 30,
                isActive: true
            });

            assert.ok(service.id);
            console.log("PASS: Create service");

            // Test service update
            const updatedService =
                await repositories.services.update(service.id, {
                    durationMinutes: 45
                });

            assert.equal(updatedService.durationMinutes, 45);
            console.log("PASS: Update service");

            // Test service deactivation
            const inactiveService =
                await repositories.services.deactivate(service.id);

            assert.equal(inactiveService.isActive, false);
            console.log("PASS: Deactivate service");

            const customers = await repositories.users.findAll({
                role: "CUSTOMER",
                isActive: true
            });

            const employees =
                await repositories.employees.findActiveEmployees();

            assert.ok(customers.length > 0);
            assert.ok(employees.length > 0);

            // Find a free test time
            const startAt = new Date();
            startAt.setUTCDate(startAt.getUTCDate() + 30);
            startAt.setUTCHours(8, 0, 0, 0);

            let endAt;

            for (let attempt = 0; attempt < 365; attempt++) {
                endAt = new Date(startAt.getTime() + 30 * 60000);

                const conflicts =
                    await repositories.appointments.findAppointments(
                        employees[0].id,
                        startAt,
                        endAt
                    );

                if (conflicts.length === 0) break;

                startAt.setUTCDate(startAt.getUTCDate() + 1);

                if (attempt === 364) {
                    throw new Error("No free test time found");
                }
            }

            const activeServices =
                await repositories.services.findActiveServices();

            const bookingService = activeServices[0];

            assert.ok(bookingService);

            endAt = new Date(
                startAt.getTime() +
                bookingService.durationMinutes * 60000
            );

            const appointment =
                await repositories.appointments.create({
                    customerId: customers[0].id,
                    employeeId: employees[0].id,
                    serviceId: bookingService.id,
                    startAt,
                    endAt,
                    status: "PENDING"
                });

            assert.equal(appointment.status, "PENDING");
            console.log("PASS: Create appointment");

            // Test conditional status update
            const confirmed =
                await repositories.appointments.updateStatusIfCurrent({
                    appointmentId: appointment.id,
                    expectedStatus: "PENDING",
                    newStatus: "CONFIRMED"
                });

            assert.equal(confirmed.status, "CONFIRMED");
            console.log("PASS: Conditional status update");

            // Test stale update rejection
            const stale =
                await repositories.appointments.updateStatusIfCurrent({
                    appointmentId: appointment.id,
                    expectedStatus: "PENDING",
                    newStatus: "CONFIRMED"
                });

            assert.equal(stale, null);
            console.log("PASS: Reject stale status update");

            // Test incorrect customer rejection
            const unauthorized =
                await repositories.appointments.cancelIfEligible({
                    appointmentId: appointment.id,
                    customerId: "00000000-0000-4000-8000-000000000000",
                    expectedStatus: "CONFIRMED",
                    newStatus: "CANCELLED",
                    now: new Date()
                });

            assert.equal(unauthorized, null);
            console.log("PASS: Reject incorrect customer");

            // Test valid cancellation
            const cancelled =
                await repositories.appointments.cancelIfEligible({
                    appointmentId: appointment.id,
                    customerId: customers[0].id,
                    expectedStatus: "CONFIRMED",
                    newStatus: "CANCELLED",
                    now: new Date()
                });

            assert.equal(cancelled.status, "CANCELLED");
            console.log("PASS: Cancel appointment");

            throw ROLLBACK;
        });
    } catch (error) {
        if (error !== ROLLBACK) throw error;

        console.log("Test changes rolled back successfully");
        console.log("All 8 repository write checks passed!");
    }
}

main()
    .catch(error => {
        console.error("Repository write test failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });