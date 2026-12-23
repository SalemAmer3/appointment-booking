const prisma = require("../config/prisma.cjs");

const {
    BookingError,
    validateBooking
} = require("./booking.service.cjs");

const {
    createAppointmentRepository
} = require("../repositories/appointment.repository.cjs");

const {
    createAvailabilityRepository
} = require("../repositories/availability.repository.cjs");

const {
    isValidDate
} = require("../controllers/availability.controller.cjs");

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidId(value) {
    return typeof value === "string" &&
        UUID_PATTERN.test(value);
}

function validateCustomer(user) {
    if (!user || !isValidId(user.id)) {
        throw new BookingError(
            "UNAUTHORIZED",
            "Authentication is required.",
            401
        );
    }

    if (user.role !== "CUSTOMER") {
        throw new BookingError(
            "FORBIDDEN",
            "Only customers can book appointments.",
            403
        );
    }
}

function validateInput(body) {
    if (
        !body ||
        !isValidId(body.serviceId) ||
        !isValidId(body.employeeId)
    ) {
        throw new BookingError(
            "INVALID_REQUEST",
            "Valid serviceId and employeeId are required.",
            400
        );
    }

    if (
        typeof body.startAt !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(body.startAt) ||
        !isValidDate(body.startAt.slice(0, 10)) ||
        !Number.isFinite(new Date(body.startAt).getTime())
    ) {
        throw new BookingError(
            "INVALID_DATE",
            "A valid date-time with timezone is required.",
            400
        );
    }

    if (
        body.notes !== undefined &&
        typeof body.notes !== "string"
    ) {
        throw new BookingError(
            "INVALID_NOTES",
            "Notes must be a string.",
            400
        );
    }
}

function createBookingIntegrationService(
    db = prisma,
    clock = () => new Date()
) {
    return {
        async bookAppointment(user, body) {
            validateCustomer(user);
            validateInput(body);

            for (let attempt = 0; attempt < 3; attempt++) {
                try {
                    return await db.$transaction(
                        async tx => {
                            const customer =
                                await tx.user.findUnique({
                                    where: {
                                        id: user.id
                                    }
                                });

                            if (
                                !customer ||
                                !customer.isActive ||
                                customer.role !== "CUSTOMER"
                            ) {
                                throw new BookingError(
                                    "FORBIDDEN",
                                    "Active customer account required.",
                                    403
                                );
                            }

                            const availability =
                                createAvailabilityRepository(tx);

                            const appointments =
                                createAppointmentRepository(tx);

                            const service =
                                await availability.findServiceById(
                                    body.serviceId
                                );

                            const employees =
                                await availability.findActiveEmployees();

                            const employee = employees.find(
                                item => item.id ===
                                    body.employeeId.toLowerCase()
                            );

                            const startAt =
                                new Date(body.startAt);

                            const date = startAt
                                .toISOString()
                                .slice(0, 10);

                            const workingPeriod =
                                await availability.getWorkingPeriod(
                                    body.employeeId,
                                    date
                                );

                            const existingAppointments =
                                workingPeriod && employee
                                    ? await availability.findAppointments(
                                        employee.id,
                                        workingPeriod.start,
                                        workingPeriod.end
                                    )
                                    : [];

                            const validated =
                                validateBooking({
                                    service,
                                    employee,
                                    startAt: body.startAt,
                                    workingPeriod,
                                    appointments: existingAppointments,
                                    now: clock()
                                });

                            return appointments.create({
                                ...validated,
                                startAt: new Date(validated.startAt),
                                endAt: new Date(validated.endAt),
                                customerId: user.id,
                                notes: body.notes ?? null
                            });
                        },
                        {
                            isolationLevel: "Serializable"
                        }
                    );

                } catch (error) {
                    const details = [
                        error.message,
                        JSON.stringify(error.meta || {})
                    ].join(" ");

                    if (/23P01|exclusion|no_overlap/i.test(details)) {
                        throw new BookingError(
                            "SLOT_UNAVAILABLE",
                            "The selected slot is no longer available.",
                            409
                        );
                    }

                    if (error.code === "P2034") {
                        if (attempt < 2) {
                            continue;
                        }

                        throw new BookingError(
                            "BOOKING_CONFLICT",
                            "Booking conflict. Please try again.",
                            409
                        );
                    }

                    throw error;
                }
            }
        }
    };
}

module.exports = {
    isValidId,
    createBookingIntegrationService
};