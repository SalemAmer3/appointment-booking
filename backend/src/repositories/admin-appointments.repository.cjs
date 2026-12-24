const prisma = require("../config/prisma.cjs");

function createAdminAppointmentsRepository(db = prisma) {
    return {
        async findAll(filters = {}) {
            return db.appointment.findMany({
                where: filters,
                orderBy: {
                    startAt: "asc"
                }
            });
        },

        async findById(id) {
            return db.appointment.findUnique({
                where: { id }
            });
        },

        async findServiceById(id) {
            return db.service.findUnique({
                where: { id }
            });
        },

        async isActiveEmployee(id) {
            const [employee, user] = await Promise.all([
                db.employee.findUnique({
                    where: { id }
                }),
                db.user.findUnique({
                    where: { id }
                })
            ]);

            return Boolean(
                employee &&
                employee.isActive &&
                user &&
                user.isActive &&
                user.role === "EMPLOYEE"
            );
        },

        async findConflict({
            appointmentId,
            employeeId,
            startAt,
            endAt
        }) {
            return db.appointment.findFirst({
                where: {
                    id: {
                        not: appointmentId
                    },
                    employeeId,
                    status: {
                        not: "CANCELLED"
                    },
                    startAt: {
                        lt: endAt
                    },
                    endAt: {
                        gt: startAt
                    }
                }
            });
        },

        async updateIfUnchanged(appointment, data) {
            const rows = await db.appointment.updateManyAndReturn({
                where: {
                    id: appointment.id,
                    status: appointment.status,
                    employeeId: appointment.employeeId,
                    startAt: appointment.startAt,
                    endAt: appointment.endAt,
                    notes: appointment.notes
                },
                data
            });

            return rows[0] || null;
        }
    };
}

module.exports = {
    createAdminAppointmentsRepository
};