const {
    AppointmentContext
} = require("../patterns/state/appointment.context.cjs");

const STATUSES = [
    "PENDING",
    "CONFIRMED",
    "CANCELLED",
    "COMPLETED",
    "NO_SHOW"
];

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class AdminAppointmentError extends Error {
    constructor(code, message, statusCode) {
        super(message);

        this.name = "AdminAppointmentError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function fail(code, message, statusCode = 400) {
    throw new AdminAppointmentError(
        code,
        message,
        statusCode
    );
}

function validateAdmin(user) {
    if (!user || !user.id) {
        fail(
            "UNAUTHORIZED",
            "Authentication is required.",
            401
        );
    }

    if (user.role !== "ADMIN") {
        fail(
            "FORBIDDEN",
            "Administrator access is required.",
            403
        );
    }
}

function validateId(id) {
    if (
        typeof id !== "string" ||
        !UUID_PATTERN.test(id)
    ) {
        fail("INVALID_ID", "Invalid identifier.");
    }
}

function validateStatus(status) {
    if (!STATUSES.includes(status)) {
        fail(
            "INVALID_STATUS",
            "Invalid appointment status."
        );
    }
}

function parseDay(date) {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        fail("INVALID_DATE", "Use YYYY-MM-DD.");
    }

    const parsed = new Date(`${date}T00:00:00.000Z`);

    if (
        !Number.isFinite(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date
    ) {
        fail("INVALID_DATE", "Invalid calendar date.");
    }

    return parsed;
}

function parseStart(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(value)
    ) {
        fail(
            "INVALID_START_TIME",
            "A date-time with timezone is required."
        );
    }

    parseDay(value.slice(0, 10));

    const parsed = new Date(value);

    if (!Number.isFinite(parsed.getTime())) {
        fail("INVALID_START_TIME", "Invalid start time.");
    }

    return parsed;
}

function serializeAppointment(record) {
    const { id, ...fields } = record;

    return {
        appointmentId: id,
        ...fields
    };
}

function createAdminAppointmentsService(
    repository,
    {
        clock = () => new Date(),
        getWorkingPeriod
    } = {}
) {
    return {
        async getAppointments(user, query = {}) {
            validateAdmin(user);

            const filters = {};

            const allowed = [
                "date",
                "employeeId",
                "customerId",
                "status"
            ];

            for (const key of Object.keys(query)) {
                if (!allowed.includes(key)) {
                    fail("INVALID_FILTER", "Unknown filter.");
                }
            }

            if (query.status !== undefined) {
                validateStatus(query.status);
                filters.status = query.status;
            }

            if (query.employeeId !== undefined) {
                validateId(query.employeeId);
                filters.employeeId = query.employeeId;
            }

            if (query.customerId !== undefined) {
                validateId(query.customerId);
                filters.customerId = query.customerId;
            }

            if (query.date !== undefined) {
                const start = parseDay(query.date);

                const end = new Date(
                    start.getTime() + 86400000
                );

                filters.startAt = {
                    gte: start,
                    lt: end
                };
            }

            const appointments =
                await repository.findAll(filters);

            return appointments.map(serializeAppointment);
        },

        async updateAppointment(user, id, body) {
            validateAdmin(user);
            validateId(id);

            if (
                !body ||
                typeof body !== "object" ||
                Array.isArray(body) ||
                Object.keys(body).length === 0
            ) {
                fail(
                    "INVALID_REQUEST",
                    "Update data is required."
                );
            }

            const allowed = [
                "status",
                "employeeId",
                "startAt",
                "notes"
            ];

            for (const key of Object.keys(body)) {
                if (!allowed.includes(key)) {
                    fail(
                        "INVALID_FIELD",
                        `Field ${key} cannot be updated.`
                    );
                }
            }

            const appointment =
                await repository.findById(id);

            if (!appointment) {
                fail(
                    "APPOINTMENT_NOT_FOUND",
                    "Appointment not found.",
                    404
                );
            }

            const data = {};

            if (body.status !== undefined) {
                validateStatus(body.status);

                const context = new AppointmentContext(
                    appointment.status
                );

                try {
                    data.status = context.transitionTo(
                        body.status
                    );
                } catch (error) {
                    if (error.statusCode !== 400 &&
                        error.code !== "INVALID_STATE_TRANSITION") {
                        throw error;
                    }

                    fail(
                        "INVALID_STATE_TRANSITION",
                        error.message
                    );
                }
            }

            if (body.notes !== undefined) {
                if (
                    typeof body.notes !== "string"
                ) {
                    fail(
                        "INVALID_NOTES",
                        "Notes must be a string."
                    );
                }

                data.notes = body.notes.trim();
            }

            const changingSchedule =
                body.employeeId !== undefined ||
                body.startAt !== undefined;

            if (changingSchedule) {
                const newStatus =
                    data.status || appointment.status;

                if (
                    !["PENDING", "CONFIRMED"].includes(
                        appointment.status
                    ) ||
                    !["PENDING", "CONFIRMED"].includes(
                        newStatus
                    )
                ) {
                    fail(
                        "RESCHEDULE_NOT_ALLOWED",
                        "Only active appointments can be rescheduled."
                    );
                }

                const employeeId =
                    body.employeeId ?? appointment.employeeId;

                validateId(employeeId);

                if (
                    !(await repository.isActiveEmployee(
                        employeeId
                    ))
                ) {
                    fail(
                        "EMPLOYEE_NOT_FOUND",
                        "Active employee not found.",
                        404
                    );
                }

                const service =
                    await repository.findServiceById(
                        appointment.serviceId
                    );

                if (!service || !service.isActive) {
                    fail(
                        "SERVICE_NOT_FOUND",
                        "Active service not found.",
                        404
                    );
                }

                const startAt =
                    body.startAt !== undefined
                        ? parseStart(body.startAt)
                        : new Date(appointment.startAt);

                if (startAt <= new Date(clock())) {
                    fail(
                        "INVALID_START_TIME",
                        "Appointment must be in the future."
                    );
                }

                const endAt = new Date(
                    startAt.getTime() +
                    service.durationMinutes * 60000
                );

                if (typeof getWorkingPeriod !== "function") {
                    throw new Error(
                        "Shared working-hours policy is not configured."
                    );
                }

                const period = await getWorkingPeriod(
                    employeeId,
                    startAt.toISOString().slice(0, 10)
                );

                if (
                    !period ||
                    startAt < new Date(period.start) ||
                    endAt > new Date(period.end)
                ) {
                    fail(
                        "OUTSIDE_WORKING_HOURS",
                        "Appointment is outside working hours."
                    );
                }

                const conflict =
                    await repository.findConflict({
                        appointmentId: id,
                        employeeId,
                        startAt,
                        endAt
                    });

                if (conflict) {
                    fail(
                        "SLOT_UNAVAILABLE",
                        "The selected slot is unavailable.",
                        409
                    );
                }

                data.employeeId = employeeId;
                data.startAt = startAt;
                data.endAt = endAt;
            }

            let updated;

            try {
                updated =
                    await repository.updateIfUnchanged(
                        appointment,
                        data
                    );

            } catch (error) {
                const details = [
                    error.message,
                    JSON.stringify(error.meta || {})
                ].join(" ");

                if (/23P01|exclusion|no_overlap/i.test(details)) {
                    fail(
                        "SLOT_UNAVAILABLE",
                        "The selected slot is unavailable.",
                        409
                    );
                }

                throw error;
            }

            if (!updated) {
                fail(
                    "APPOINTMENT_CHANGED",
                    "Appointment changed. Refresh and try again.",
                    409
                );
            }

            return serializeAppointment(updated);
        }
    };
}

module.exports = {
    AdminAppointmentError,
    createAdminAppointmentsService
};