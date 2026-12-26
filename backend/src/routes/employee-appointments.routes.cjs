const { createEmployeeAppointmentsRepository } = require("../repositories/employee-appointments.repository.cjs");
const { createEmployeeAppointmentsService } = require("../services/employee-appointments.service.cjs");
const { requireRole } = require("../middleware/auth.middleware.cjs");

function toAppointmentDto({ id, ...fields }) {
    return { ...fields, appointmentId: id };
}

function createEmployeeAppointmentsRouter({ express, authenticate, db }) {
    const router = express.Router();
    const service = createEmployeeAppointmentsService(createEmployeeAppointmentsRepository(db));

    router.get("/employee/appointments", authenticate, requireRole("EMPLOYEE"), async (req, res, next) => {
        try {
            const appointments = await service.getAppointments(req.user);
            return res.status(200).json(appointments.map(toAppointmentDto));
        } catch (error) {
            return next(error);
        }
    });

    router.patch("/employee/appointments/:id/status", authenticate, requireRole("EMPLOYEE"), async (req, res, next) => {
        try {
            const updated = await service.updateStatus(req.user, req.params.id, req.body?.status);
            return res.status(200).json(toAppointmentDto(updated));
        } catch (error) {
            return next(error);
        }
    });
    return router;
}

module.exports = { createEmployeeAppointmentsRouter };
