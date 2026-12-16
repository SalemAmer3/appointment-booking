
const {
    hasOverlap
} = require("./availability.service.cjs");

class BookingError extends Error {
    constructor(code, message, statusCode) {
        super(message);
        this.name = "BookingError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function validateBooking({
    service,
    employee,
    startAt,
    workingPeriod,
    appointments = [],
    now = new Date()
}) {
    if (!service || !service.isActive) {
        throw new BookingError(
            "INVALID_SERVICE",
            "Service is unavailable.",
            400
        );
    }

    if (!employee || !employee.isActive) {
        throw new BookingError(
            "INVALID_EMPLOYEE",
            "Employee is unavailable.",
            400
        );
    }

    if (
        typeof startAt !== "string" ||
        !/T.*(Z|[+-]\d{2}:\d{2})$/.test(startAt)
    ) {
        throw new BookingError(
            "INVALID_DATE",
            "A date-time with timezone is required.",
            400
        );
    }

    const start = new Date(startAt).getTime();
    const currentTime = new Date(now).getTime();

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(currentTime) ||
        start <= currentTime
    ) {
        throw new BookingError(
            "INVALID_DATE",
            "Appointment must be in the future.",
            400
        );
    }

    if (
        !Number.isInteger(service.durationMinutes) ||
        service.durationMinutes <= 0
    ) {
        throw new BookingError(
            "INVALID_DURATION",
            "Invalid service duration.",
            400
        );
    }

    const durationMs =
        service.durationMinutes * 60 * 1000;

    const end = start + durationMs;

    const workingStart =
        new Date(workingPeriod?.start).getTime();

    const workingEnd =
        new Date(workingPeriod?.end).getTime();

    if (
        !Number.isFinite(workingStart) ||
        !Number.isFinite(workingEnd) ||
        workingStart >= workingEnd ||
        start < workingStart ||
        end > workingEnd
    ) {
        throw new BookingError(
            "OUTSIDE_WORKING_HOURS",
            "Appointment is outside working hours.",
            400
        );
    }

    if ((start - workingStart) % durationMs !== 0) {
        throw new BookingError(
            "INVALID_SLOT",
            "Select a valid appointment slot.",
            400
        );
    }

    const conflict = appointments.some(appointment => {
        if (
            appointment.employeeId !== employee.id ||
            appointment.status === "CANCELLED"
        ) {
            return false;
        }

        return hasOverlap(
            start,
            end,
            new Date(appointment.startAt).getTime(),
            new Date(appointment.endAt).getTime()
        );
    });

    if (conflict) {
        throw new BookingError(
            "SLOT_UNAVAILABLE",
            "The selected slot is no longer available.",
            409
        );
    }

    return {
        serviceId: service.id,
        employeeId: employee.id,
        startAt: new Date(start).toISOString(),
        endAt: new Date(end).toISOString(),
        status: "PENDING"
    };
}

module.exports = {
    BookingError,
    validateBooking
};
