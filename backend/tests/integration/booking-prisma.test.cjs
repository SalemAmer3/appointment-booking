const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const url = new URL(process.env.DATABASE_URL || "");

if (
    url.hostname !== "127.0.0.1" ||
    url.pathname !== "/appointment_booking_test"
) {
    throw new Error(
        "Use the isolated local test database."
    );
}

const prisma = require("../../src/config/prisma.cjs");

const {
    createBookingIntegrationService
} = require("../../src/services/booking-integration.service.cjs");

const {
    createAvailabilityRepository
} = require("../../src/repositories/availability.repository.cjs");

const {
    createAppointmentRepository
} = require("../../src/repositories/appointment.repository.cjs");

const {
    createCustomerAppointmentsService
} = require("../../src/services/customer-appointments.service.cjs");

const {
    generateAvailableSlots
} = require("../../src/services/availability.service.cjs");

test("PostgreSQL booking lifecycle", async t => {
    const customerId = randomUUID();
    const employeeId = randomUUID();
    const secondCustomerId = randomUUID();
    const serviceId = randomUUID();

    const customer = {
        id: customerId,
        role: "CUSTOMER"
    };

    const secondCustomer = {
        id: secondCustomerId,
        role: "CUSTOMER"
    };

    const clock = () =>
        new Date("2030-01-01T00:00:00Z");

    const booking =
        createBookingIntegrationService(
            prisma,
            clock
        );

    const availability =
        createAvailabilityRepository(prisma);

    const customerAppointments =
        createCustomerAppointmentsService(
            createAppointmentRepository(prisma),
            clock
        );

    const request = {
        serviceId,
        employeeId,
        startAt: "2030-01-10T09:00:00Z",
        notes: "Booking integration test"
    };

    let appointment;

    async function createUser(id, role) {
        return prisma.user.create({
            data: {
                id,
                name: `Integration ${role}`,
                email: `${id}@example.test`,
                phone: "0590000000",
                passwordHash: "TEST_ONLY",
                role
            }
        });
    }

    async function readSlots() {
        const period =
            availability.getWorkingPeriod(
                employeeId,
                "2030-01-10"
            );

        const appointments =
            await availability.findAppointments(
                employeeId,
                period.start,
                period.end
            );

        return generateAvailableSlots({
            employeeId,
            workingStart: period.start,
            workingEnd: period.end,
            durationMinutes: 30,
            appointments,
            now: clock()
        });
    }

    try {
        await createUser(customerId, "CUSTOMER");
        await createUser(secondCustomerId, "CUSTOMER");
        await createUser(employeeId, "EMPLOYEE");

        await prisma.employee.create({
            data: {
                id: employeeId,
                isActive: true
            }
        });

        await prisma.service.create({
            data: {
                id: serviceId,
                name: "Integration Service",
                durationMinutes: 30,
                isActive: true
            }
        });

        await t.test("Initial slot is available", async () => {
            const slots = await readSlots();

            assert.ok(
                slots.some(slot =>
                    Date.parse(slot.startAt) ===
                    Date.parse(request.startAt)
                )
            );
        });

        await t.test("Customer booking is saved", async () => {
            appointment =
                await booking.bookAppointment(
                    customer,
                    request
                );

            assert.equal(appointment.status, "PENDING");
            assert.equal(appointment.customerId, customerId);

            assert.equal(
                appointment.endAt.toISOString(),
                "2030-01-10T09:30:00.000Z"
            );
        });

        await t.test("Booked slot disappears", async () => {
            const slots = await readSlots();

            assert.ok(
                !slots.some(slot =>
                    Date.parse(slot.startAt) ===
                    Date.parse(request.startAt)
                )
            );
        });

        await t.test("Overlapping booking is rejected", async () => {
            await assert.rejects(
                () => booking.bookAppointment(
                    secondCustomer,
                    request
                ),
                { statusCode: 409 }
            );
        });

        await t.test("Customer retrieves own appointments", async () => {
            const rows =
                await customerAppointments.getMyAppointments(
                    customer
                );

            assert.equal(rows.length, 1);
            assert.equal(rows[0].id, appointment.id);
        });

        await t.test("Another customer cannot cancel booking", async () => {
            await assert.rejects(
                () => customerAppointments.cancelAppointment(
                    secondCustomer,
                    appointment.id
                ),
                { statusCode: 403 }
            );
        });

        await t.test("Customer cancellation persists", async () => {
            const result =
                await customerAppointments.cancelAppointment(
                    customer,
                    appointment.id
                );

            assert.equal(result.status, "CANCELLED");

            const stored =
                await prisma.appointment.findUnique({
                    where: {
                        id: appointment.id
                    }
                });

            assert.equal(stored.status, "CANCELLED");
        });

        await t.test("Cancelled slot becomes available", async () => {
            const slots = await readSlots();

            assert.ok(
                slots.some(slot =>
                    Date.parse(slot.startAt) ===
                    Date.parse(request.startAt)
                )
            );
        });

        await t.test("Concurrent booking allows only one customer", async () => {
            const results = await Promise.allSettled([
                booking.bookAppointment(customer, request),
                booking.bookAppointment(secondCustomer, request)
            ]);

            const accepted = results.filter(
                item => item.status === "fulfilled"
            );

            const rejected = results.filter(
                item => item.status === "rejected"
            );

            assert.equal(accepted.length, 1);
            assert.equal(rejected.length, 1);
            assert.equal(rejected[0].reason.statusCode, 409);

            const count = await prisma.appointment.count({
                where: {
                    serviceId,
                    employeeId,
                    status: {
                        not: "CANCELLED"
                    }
                }
            });

            assert.equal(count, 1);
        });

        await t.test("Invalid service ID returns 400", async () => {
            await assert.rejects(
                () => booking.bookAppointment(customer, {
                    ...request,
                    serviceId: "invalid-id"
                }),
                { statusCode: 400 }
            );
        });

        await t.test("Employee cannot book as a customer", async () => {
            await assert.rejects(
                () => booking.bookAppointment({
                    id: employeeId,
                    role: "EMPLOYEE"
                }, request),
                { statusCode: 403 }
            );
        });

    } finally {
        try {
            await prisma.appointment.deleteMany({
                where: { serviceId }
            });

            await prisma.employee.deleteMany({
                where: { id: employeeId }
            });

            await prisma.service.deleteMany({
                where: { id: serviceId }
            });

            await prisma.user.deleteMany({
                where: {
                    id: {
                        in: [
                            customerId,
                            secondCustomerId,
                            employeeId
                        ]
                    }
                }
            });

        } finally {
            await prisma.$disconnect();
        }
    }
});