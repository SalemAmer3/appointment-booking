
/**
 * SAB-21 - Appointment Availability
 * Requirements: FR-05, FR-06
 */

/**
 * Checks whether two time intervals overlap.
 */
function hasOverlap(startA, endA, startB, endB) {
    return startA < endB && endA > startB;
}

/**
 * Generates available appointment slots
 * for one employee within a working period.
 */
function generateAvailableSlots({
    employeeId,
    workingStart,
    workingEnd,
    durationMinutes,
    appointments = [],
    now = new Date()
}) {
    const start = new Date(workingStart).getTime();
    const end = new Date(workingEnd).getTime();
    const currentTime = new Date(now).getTime();

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        !Number.isFinite(currentTime) ||
        start >= end
    ) {
        throw new Error("Invalid working period");
    }

    if (
        !Number.isInteger(durationMinutes) ||
        durationMinutes <= 0
    ) {
        throw new Error("Invalid service duration");
    }

    const durationMs = durationMinutes * 60 * 1000;
    const slots = [];

    const blockingAppointments = appointments
        .filter(appointment =>
            appointment.employeeId === employeeId &&
            appointment.status !== "CANCELLED"
        )
        .map(appointment => {
            const startAt = new Date(
                appointment.startAt
            ).getTime();

            const endAt = new Date(
                appointment.endAt
            ).getTime();

            if (
                !Number.isFinite(startAt) ||
                !Number.isFinite(endAt) ||
                startAt >= endAt
            ) {
                throw new Error("Invalid appointment period");
            }

            return { startAt, endAt };
        });

    for (
        let slotStart = start;
        slotStart + durationMs <= end;
        slotStart += durationMs
    ) {
        const slotEnd = slotStart + durationMs;

        if (slotStart <= currentTime) {
            continue;
        }

        const isBooked = blockingAppointments.some(
            appointment => hasOverlap(
                slotStart,
                slotEnd,
                appointment.startAt,
                appointment.endAt
            )
        );

        if (!isBooked) {
            slots.push({
                employeeId,
                startAt: new Date(slotStart).toISOString(),
                endAt: new Date(slotEnd).toISOString()
            });
        }
    }

    return slots;
}

module.exports = {
    hasOverlap,
    generateAvailableSlots
};

