const prisma = require("../config/prisma.cjs");

const {
    createAppointmentRepository
} = require("./appointment.repository.cjs");

const {
    createEmployeeRepository
} = require("./employee.repository.cjs");

const {
    createServiceRepository
} = require("./service.repository.cjs");

const {
    getWorkingPeriod
} = require("../config/working-hours.cjs");

function createAvailabilityRepository(db = prisma) {
    const appointments =
        createAppointmentRepository(db);

    const employees =
        createEmployeeRepository(db);

    const services =
        createServiceRepository(db);

    return {
        findServiceById(serviceId) {
            return services.findById(serviceId);
        },

        findActiveEmployees() {
            return employees.findActiveEmployees();
        },

        getWorkingPeriod(employeeId, date) {
            return getWorkingPeriod(employeeId, date);
        },

        findAppointments(employeeId, start, end) {
            return appointments.findAppointments(
                employeeId,
                start,
                end
            );
        }
    };
}

module.exports = {
    createAvailabilityRepository
};