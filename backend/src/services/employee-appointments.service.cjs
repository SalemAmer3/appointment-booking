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
        }
    };
}

module.exports = { EmployeeAppointmentError, createEmployeeAppointmentsService };
