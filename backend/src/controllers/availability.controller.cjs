
const {
    generateAvailableSlots
} = require("../services/availability.service.cjs");

function isValidDate(date) {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const parsed = new Date(`${date}T00:00:00Z`);

    return (
        Number.isFinite(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
    );
}

function createAvailabilityController(repository) {
    return async function getAvailability(req, res, next) {
        try {
            const { serviceId, date } = req.query;

            if (
                typeof serviceId !== "string" ||
                !serviceId.trim() ||
                !isValidDate(date)
            ) {
                return res.status(400).json({
                    error: {
                        code: "INVALID_REQUEST",
                        message: "A valid serviceId and date are required."
                    }
                });
            }

            const service = await repository.findServiceById(
                serviceId
            );

            if (!service || !service.isActive) {
                return res.status(404).json({
                    error: {
                        code: "SERVICE_NOT_FOUND",
                        message: "Active service not found."
                    }
                });
            }

            const employees =
                await repository.findActiveEmployees();

            const slots = [];

            for (const employee of employees) {
                if (!employee.isActive) {
                    continue;
                }

                const workingPeriod =
                    await repository.getWorkingPeriod(
                        employee.id,
                        date
                    );

                if (!workingPeriod) {
                    continue;
                }

                const appointments =
                    await repository.findAppointments(
                        employee.id,
                        workingPeriod.start,
                        workingPeriod.end
                    );

                const employeeSlots = generateAvailableSlots({
                    employeeId: employee.id,
                    workingStart: workingPeriod.start,
                    workingEnd: workingPeriod.end,
                    durationMinutes: service.durationMinutes,
                    appointments
                });

                slots.push(...employeeSlots);
            }

            slots.sort((a, b) =>
                a.startAt.localeCompare(b.startAt) ||
                a.employeeId.localeCompare(b.employeeId)
            );

            return res.status(200).json({
                serviceId,
                date,
                slots
            });

        } catch (error) {
            return next(error);
        }
    };
}

module.exports = {
    isValidDate,
    createAvailabilityController
};
