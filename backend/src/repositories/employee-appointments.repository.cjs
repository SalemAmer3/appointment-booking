const prisma = require("../config/prisma.cjs");
const { createAppointmentRepository } = require("./appointment.repository.cjs");

function createEmployeeAppointmentsRepository(db = prisma) {
    const appointments = createAppointmentRepository(db);
    return {
        async isActiveEmployee(id) {
            const employee = await db.employee.findUnique({
                where: { id },
                select: {
                    isActive: true,
                    user: { select: { isActive: true, role: true } }
                }
            });
            return Boolean(employee?.isActive && employee.user?.isActive &&
                employee.user.role === "EMPLOYEE");
        },
        findByEmployeeId(id) {
            return appointments.findByEmployeeId(id);
        },
        findById(id) {
            return appointments.findById(id);
        },
        async updateStatusIfAssigned({ appointmentId, employeeId, expectedStatus, newStatus }) {
            const rows = await db.appointment.updateManyAndReturn({
                where: { id: appointmentId, employeeId, status: expectedStatus },
                data: { status: newStatus }
            });
            return rows[0] ?? null;
        }
    };
}

module.exports = { createEmployeeAppointmentsRepository };
