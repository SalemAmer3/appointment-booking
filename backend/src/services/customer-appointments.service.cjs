
const {
    AppointmentContext
} = require("../patterns/state/appointment.context.cjs");

class CustomerAppointmentError extends Error {
    constructor(code, message, statusCode) {
        super(message);
        this.name = "CustomerAppointmentError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function validateCustomer(user) {
    if (
        !user ||
        typeof user.id !== "string" ||
        !user.id.trim()
    ) {
        throw new CustomerAppointmentError(
            "UNAUTHORIZED",
            "Authentication is required.",
            401
        );
    }

    if (user.role !== "CUSTOMER") {
        throw new CustomerAppointmentError(
            "FORBIDDEN",
            "Only customers can perform this operation.",
            403
        );
    }
}

function createCustomerAppointmentsService(
    repository,
    clock = () => new Date()
) {
    return {
        async getMyAppointments(user) {
            validateCustomer(user);

            return repository.findByCustomerId(user.id);
        },

        async cancelAppointment(user, appointmentId) {
            validateCustomer(user);

            if (
                typeof appointmentId !== "string" ||
                !appointmentId.trim()
            ) {
                throw new CustomerAppointmentError(
                    "INVALID_APPOINTMENT_ID",
                    "Appointment ID is required.",
                    400
                );
            }

            const appointment =
                await repository.findById(appointmentId);

            if (!appointment) {
                throw new CustomerAppointmentError(
                    "APPOINTMENT_NOT_FOUND",
                    "Appointment not found.",
                    404
                );
            }

            if (appointment.customerId !== user.id) {
                throw new CustomerAppointmentError(
                    "FORBIDDEN",
                    "You can only cancel your own appointments.",
                    403
                );
            }

            const context = new AppointmentContext(
                appointment.status
            );

            const newStatus = context.cancel();

            const startTime =
                new Date(appointment.startAt).getTime();

            const now = new Date(clock()).getTime();

            if (
                !Number.isFinite(startTime) ||
                !Number.isFinite(now) ||
                startTime <= now
            ) {
                throw new CustomerAppointmentError(
                    "CANCELLATION_NOT_ALLOWED",
                    "Started appointments cannot be cancelled.",
                    400
                );
            }

            const updated =
                await repository.cancelIfEligible({
                    appointmentId,
                    customerId: user.id,
                    expectedStatus: appointment.status,
                    newStatus,
                    now: new Date(now)
                });

            if (!updated) {
                throw new CustomerAppointmentError(
                    "APPOINTMENT_CHANGED",
                    "Appointment changed. Please refresh and try again.",
                    409
                );
            }

            return updated;
        }
    };
}

module.exports = {
    CustomerAppointmentError,
    createCustomerAppointmentsService
};
