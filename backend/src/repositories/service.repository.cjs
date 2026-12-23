const prisma = require("../config/prisma.cjs");

function createServiceRepository(db = prisma) {
    return {
        create(data) {
            return db.service.create({
                data
            });
        },

        findById(id) {
            return db.service.findUnique({
                where: { id }
            });
        },

        findAll(filters = {}) {
            return db.service.findMany({
                where: filters,
                orderBy: {
                    name: "asc"
                }
            });
        },

        findActiveServices() {
            return db.service.findMany({
                where: {
                    isActive: true
                },
                orderBy: {
                    name: "asc"
                }
            });
        },

        update(id, data) {
            return db.service.update({
                where: { id },
                data
            });
        },

        deactivate(id) {
            return db.service.update({
                where: { id },
                data: {
                    isActive: false
                }
            });
        },

        countAppointments(id) {
            return db.appointment.count({
                where: {
                    serviceId: id
                }
            });
        }
    };
}

module.exports = { createServiceRepository };