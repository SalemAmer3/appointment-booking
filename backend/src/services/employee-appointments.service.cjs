const { AppointmentContext } = require("../patterns/state/appointment.context.cjs");

class EmployeeAppointmentError extends Error {
    constructor(code, message, statusCode) {
        super(message);
        this.name = "EmployeeAppointmentError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function createEmployeeAppointmentsService(repository) {
    async function validateEmployee(user) {
        if (!user?.id) {
            throw new EmployeeAppointmentError("UNAUTHORIZED", "Authentication is required.", 401);
        }
        if (user.role !== "EMPLOYEE") {
            throw new EmployeeAppointmentError("FORBIDDEN", "Employee access is required.", 403);
        }
        if (!(await repository.isActiveEmployee(user.id))) {
            throw new EmployeeAppointmentError("FORBIDDEN", "Active employee account is required.", 403);
        }
    }

    return {
        async getAppointments(user) {
            await validateEmployee(user);
            return repository.findByEmployeeId(user.id);
        },
        async updateStatus(user, appointmentId, status) {
            await validateEmployee(user);
            const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (typeof appointmentId !== "string" || !uuid.test(appointmentId)) {
                throw new EmployeeAppointmentError("INVALID_ID", "Invalid appointment ID.", 400);
            }
            if (!["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"].includes(status)) {
                throw new EmployeeAppointmentError("INVALID_STATUS", "Invalid appointment status.", 400);
            }
            const appointment = await repository.findById(appointmentId);
            if (!appointment) {
                throw new EmployeeAppointmentError("APPOINTMENT_NOT_FOUND", "Appointment not found.", 404);
            }
            if (appointment.employeeId !== user.id) {
                throw new EmployeeAppointmentError("FORBIDDEN", "Appointment belongs to another employee.", 403);
            }
            const context = new AppointmentContext(appointment.status);
            let newStatus;
            try {
                newStatus = context.transitionTo(status);
            } catch (error) {
                throw new EmployeeAppointmentError("INVALID_STATE_TRANSITION", error.message, 400);
            }
            const updated = await repository.updateStatusIfAssigned({
                appointmentId, employeeId: user.id, expectedStatus: appointment.status, newStatus
            });
            if (!updated) {
                throw new EmployeeAppointmentError("APPOINTMENT_CHANGED", "Appointment changed. Refresh and try again.", 409);
            }
            return updated;
        }
    };
}

module.exports = { EmployeeAppointmentError, createEmployeeAppointmentsService };
