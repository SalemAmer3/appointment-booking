const prisma = require("../config/prisma.cjs");

function createAppointmentRepository(db = prisma) {
    return {
        create(data) {
            return db.appointment.create({
                data
            });
        },

        findById(id) {
            return db.appointment.findUnique({
                where: { id }
            });
        },

        findAll(filters = {}) {
            return db.appointment.findMany({
                where: filters,
                orderBy: {
                    startAt: "asc"
                }
            });
        },

        findByCustomerId(customerId) {
            return db.appointment.findMany({
                where: { customerId },
                orderBy: {
                    startAt: "desc"
                }
            });
        },

        findByEmployeeId(employeeId) {
            return db.appointment.findMany({
                where: { employeeId },
                orderBy: {
                    startAt: "asc"
                }
            });
        },

        findAppointments(employeeId, start, end) {
            return db.appointment.findMany({
                where: {
                    employeeId,
                    status: {
                        not: "CANCELLED"
                    },
                    startAt: {
                        lt: new Date(end)
                    },
                    endAt: {
                        gt: new Date(start)
                    }
                },
                orderBy: {
                    startAt: "asc"
                }
            });
        },

        update(id, data) {
            return db.appointment.update({
                where: { id },
                data
            });
        },

        async updateStatusIfCurrent({
            appointmentId,
            expectedStatus,
            newStatus
        }) {
            const updated =
                await db.appointment.updateManyAndReturn({
                    where: {
                        id: appointmentId,
                        status: expectedStatus
                    },
                    data: {
                        status: newStatus
                    }
                });

            return updated[0] || null;
        },

        async cancelIfEligible({
            appointmentId,
            customerId,
            expectedStatus,
            newStatus,
            now
        }) {
            const updated =
                await db.appointment.updateManyAndReturn({
                    where: {
                        id: appointmentId,
                        customerId,
                        status: expectedStatus,
                        startAt: {
                            gt: new Date(now)
                        }
                    },
                    data: {
                        status: newStatus
                    }
                });

            return updated[0] || null;
        }
    };
}

module.exports = { createAppointmentRepository };