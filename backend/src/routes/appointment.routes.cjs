const prisma = require("../config/prisma.cjs");

const {
    createAvailabilityRepository
} = require("../repositories/availability.repository.cjs");

const {
    createAppointmentRepository
} = require("../repositories/appointment.repository.cjs");

const {
    createAvailabilityController
} = require("../controllers/availability.controller.cjs");

const {
    createBookingController,
    toAppointmentDto
} = require("../controllers/booking.controller.cjs");

const {
    createBookingIntegrationService,
    isValidId
} = require("../services/booking-integration.service.cjs");

const {
    createCustomerAppointmentsService
} = require("../services/customer-appointments.service.cjs");

const {
    createCustomerAppointmentsController
} = require("../controllers/customer-appointments.controller.cjs");

function createAppointmentRouter({
    express,
    authenticate,
    db = prisma
}) {
    const router = express.Router();

    const availabilityController =
        createAvailabilityController(
            createAvailabilityRepository(db)
        );

    const bookingController =
        createBookingController(
            createBookingIntegrationService(db)
        );

    const customerService =
        createCustomerAppointmentsService(
            createAppointmentRepository(db)
        );

    const customerController =
        createCustomerAppointmentsController({
            async getMyAppointments(user) {
                const rows =
                    await customerService.getMyAppointments(user);

                return rows.map(toAppointmentDto);
            },

            async cancelAppointment(user, id) {
                const row =
                    await customerService.cancelAppointment(
                        user,
                        id
                    );

                return toAppointmentDto(row);
            }
        });

    router.get(
        "/availability",
        (req, res, next) => {
            if (!isValidId(req.query.serviceId)) {
                return res.status(400).json({
                    error: {
                        code: "INVALID_SERVICE_ID",
                        message: "Invalid service ID."
                    }
                });
            }

            return availabilityController(req, res, next);
        }
    );

    router.post(
        "/appointments",
        authenticate,
        bookingController
    );

    router.get(
        "/appointments/me",
        authenticate,
        customerController.getMyAppointments
    );

    router.patch(
        "/appointments/:id/cancel",
        authenticate,
        (req, res, next) => {
            if (!isValidId(req.params.id)) {
                return res.status(400).json({
                    error: {
                        code: "INVALID_APPOINTMENT_ID",
                        message: "Invalid appointment ID."
                    }
                });
            }

            return customerController.cancelAppointment(
                req,
                res,
                next
            );
        }
    );

    return router;
}

module.exports = {
    createAppointmentRouter
};