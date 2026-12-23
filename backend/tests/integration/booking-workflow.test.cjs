
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    generateAvailableSlots
} = require("../../src/services/availability.service.cjs");

const {
    validateBooking
} = require("../../src/services/booking.service.cjs");

const {
    AppointmentContext
} = require("../../src/patterns/state/appointment.context.cjs");

const {
    createCustomerAppointmentsService
} = require(
    "../../src/services/customer-appointments.service.cjs"
);

function setup() {
    const now = new Date("2026-12-19T08:00:00Z");

    const workingPeriod = {
        start: "2026-12-20T09:00:00Z",
        end: "2026-12-20T12:00:00Z"
    };

    const service = {
        id: "svc-1",
        isActive: true,
        durationMinutes: 30
    };

    const employee = {
        id: "emp-1",
        isActive: true
    };

    const customer = {
        id: "customer-1",
        role: "CUSTOMER"
    };

    const otherCustomer = {
        id: "customer-2",
        role: "CUSTOMER"
    };

    const appointments = [];

    const repository = {
        async findByCustomerId(customerId) {
            return appointments
                .filter(a => a.customerId === customerId)
                .map(a => ({ ...a }));
        },

        async findById(id) {
            const appointment =
                appointments.find(a => a.id === id);

            return appointment
                ? { ...appointment }
                : null;
        },

        async cancelIfEligible({
            appointmentId,
            customerId,
            expectedStatus,
            newStatus,
            now
        }) {
            const appointment = appointments.find(
                a =>
                    a.id === appointmentId &&
                    a.customerId === customerId &&
                    a.status === expectedStatus &&
                    new Date(a.startAt) > now
            );

            if (!appointment) {
                return null;
            }

            appointment.status = newStatus;

            return { ...appointment };
        }
    };

    const customerService =
        createCustomerAppointmentsService(
            repository,
            () => now
        );

    function getSlots(employeeId = employee.id) {
        return generateAvailableSlots({
            employeeId,
            workingStart: workingPeriod.start,
            workingEnd: workingPeriod.end,
            durationMinutes: service.durationMinutes,
            appointments,
            now
        });
    }

    function book(
        startAt,
        user = customer,
        selectedEmployee = employee
    ) {
        const validated = validateBooking({
            service,
            employee: selectedEmployee,
            startAt,
            workingPeriod,
            appointments,
            now
        });

        const appointment = {
            ...validated,
            id: `apt-${appointments.length + 1}`,
            customerId: user.id
        };

        appointments.push(appointment);

        return { ...appointment };
    }

    function changeStatus(id, status) {
        const appointment =
            appointments.find(a => a.id === id);

        const context =
            new AppointmentContext(appointment.status);

        appointment.status =
            context.transitionTo(status);

        return { ...appointment };
    }

    return {
        customer,
        otherCustomer,
        employee,
        appointments,
        customerService,
        getSlots,
        book,
        changeStatus
    };
}

test("Available slot can be booked successfully", () => {
    const system = setup();

    const slots = system.getSlots();

    assert.equal(slots.length, 6);

    const appointment =
        system.book(slots[0].startAt);

    assert.equal(appointment.status, "PENDING");
    assert.equal(
        appointment.customerId,
        system.customer.id
    );
});

test("Booking removes the selected slot from availability", () => {
    const system = setup();

    const slot = system.getSlots()[0];

    system.book(slot.startAt);

    const remainingSlots = system.getSlots();

    assert.equal(remainingSlots.length, 5);

    assert.ok(
        !remainingSlots.some(
            s => s.startAt === slot.startAt
        )
    );
});

test("Rejects double booking for the same employee", () => {
    const system = setup();

    const slot = system.getSlots()[0];

    system.book(slot.startAt);

    assert.throws(
        () => system.book(
            slot.startAt,
            system.otherCustomer
        ),
        { code: "SLOT_UNAVAILABLE" }
    );
});

test("Allows adjacent appointments", () => {
    const system = setup();

    const slots = system.getSlots();

    system.book(slots[0].startAt);
    system.book(slots[1].startAt);

    assert.equal(system.appointments.length, 2);
});

test("Allows same time with different employees", () => {
    const system = setup();

    const slot = system.getSlots()[0];

    system.book(slot.startAt);

    system.book(
        slot.startAt,
        system.otherCustomer,
        {
            id: "emp-2",
            isActive: true
        }
    );

    assert.equal(system.appointments.length, 2);
});

test("Customer can retrieve a newly booked appointment", async () => {
    const system = setup();

    const appointment =
        system.book(system.getSlots()[0].startAt);

    const appointments =
        await system.customerService.getMyAppointments(
            system.customer
        );

    assert.equal(appointments.length, 1);
    assert.equal(appointments[0].id, appointment.id);
});

test("Customer cannot view another customer's appointments", async () => {
    const system = setup();

    const slots = system.getSlots();

    system.book(slots[0].startAt, system.customer);

    system.book(
        slots[1].startAt,
        system.otherCustomer
    );

    const appointments =
        await system.customerService.getMyAppointments(
            system.customer
        );

    assert.equal(appointments.length, 1);

    assert.equal(
        appointments[0].customerId,
        system.customer.id
    );
});

test("Cancelling an appointment restores its slot", async () => {
    const system = setup();

    const slot = system.getSlots()[0];

    const appointment = system.book(slot.startAt);

    assert.equal(system.getSlots().length, 5);

    await system.customerService.cancelAppointment(
        system.customer,
        appointment.id
    );

    assert.equal(system.getSlots().length, 6);

    assert.ok(
        system.getSlots().some(
            s => s.startAt === slot.startAt
        )
    );
});

test("Cancelled slot can be booked by another customer", async () => {
    const system = setup();

    const slot = system.getSlots()[0];

    const appointment = system.book(slot.startAt);

    await system.customerService.cancelAppointment(
        system.customer,
        appointment.id
    );

    const newAppointment = system.book(
        slot.startAt,
        system.otherCustomer
    );

    assert.equal(newAppointment.status, "PENDING");

    assert.equal(
        newAppointment.customerId,
        system.otherCustomer.id
    );
});

test("Another customer cannot cancel an appointment", async () => {
    const system = setup();

    const appointment =
        system.book(system.getSlots()[0].startAt);

    await assert.rejects(
        system.customerService.cancelAppointment(
            system.otherCustomer,
            appointment.id
        ),
        {
            code: "FORBIDDEN",
            statusCode: 403
        }
    );

    assert.equal(system.getSlots().length, 5);
});

test("Confirmed appointment can be cancelled", async () => {
    const system = setup();

    const appointment =
        system.book(system.getSlots()[0].startAt);

    system.changeStatus(
        appointment.id,
        "CONFIRMED"
    );

    const cancelled =
        await system.customerService.cancelAppointment(
            system.customer,
            appointment.id
        );

    assert.equal(cancelled.status, "CANCELLED");
    assert.equal(system.getSlots().length, 6);
});

test("Completed appointment cannot be cancelled", async () => {
    const system = setup();

    const appointment =
        system.book(system.getSlots()[0].startAt);

    system.changeStatus(
        appointment.id,
        "CONFIRMED"
    );

    system.changeStatus(
        appointment.id,
        "COMPLETED"
    );

    await assert.rejects(
        system.customerService.cancelAppointment(
            system.customer,
            appointment.id
        ),
        { code: "INVALID_STATE_TRANSITION" }
    );
});

test("Cancelled appointment cannot be confirmed again", async () => {
    const system = setup();

    const appointment =
        system.book(system.getSlots()[0].startAt);

    await system.customerService.cancelAppointment(
        system.customer,
        appointment.id
    );

    assert.throws(
        () => system.changeStatus(
            appointment.id,
            "CONFIRMED"
        ),
        { code: "INVALID_STATE_TRANSITION" }
    );
});
