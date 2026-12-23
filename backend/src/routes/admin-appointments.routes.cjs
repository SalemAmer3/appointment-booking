const {
    createAdminAppointmentsRepository
} = require("../repositories/admin-appointments.repository.cjs");

const {
    createAdminAppointmentsService
} = require("../services/admin-appointments.service.cjs");

const {
    createAdminAppointmentsController
} = require("../controllers/admin-appointments.controller.cjs");

function createAdminAppointmentsRouter({
    express,
    authenticate,
    getWorkingPeriod,
    db
}) {
    const router = express.Router();

    const repository =
        createAdminAppointmentsRepository(db);

    const service =
        createAdminAppointmentsService(
            repository,
            { getWorkingPeriod }
        );

    const controller =
        createAdminAppointmentsController(service);

    router.get(
        "/admin/appointments",
        authenticate,
        controller.getAppointments
    );

    router.patch(
        "/admin/appointments/:id",
        authenticate,
        controller.updateAppointment
    );

    return router;
}

module.exports = {
    createAdminAppointmentsRouter
};