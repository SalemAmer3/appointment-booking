const prisma = require("../config/prisma.cjs");

const {
    createUserRepository
} = require("./user.repository.cjs");

const {
    createEmployeeRepository
} = require("./employee.repository.cjs");

const {
    createServiceRepository
} = require("./service.repository.cjs");

const {
    createAppointmentRepository
} = require("./appointment.repository.cjs");

function createRepositories(db = prisma) {
    const users = createUserRepository(db);
    const employees = createEmployeeRepository(db);
    const services = createServiceRepository(db);
    const appointments = createAppointmentRepository(db);

    return {
        users,
        employees,
        services,
        appointments
    };
}

module.exports = {
    createRepositories,
    createUserRepository,
    createEmployeeRepository,
    createServiceRepository,
    createAppointmentRepository
};