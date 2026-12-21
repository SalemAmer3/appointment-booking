const prisma = require("../config/prisma.cjs");

function createEmployeeRepository(db = prisma) {
    return {
        create(data) {
            return db.employee.create({
                data
            });
        },

        findById(id) {
            return db.employee.findUnique({
                where: { id }
            });
        },

        findAll() {
            return db.employee.findMany({
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            phone: true,
                            isActive: true
                        }
                    }
                }
            });
        },

        findActiveEmployees() {
            return db.employee.findMany({
                where: {
                    isActive: true,
                    user: {
                        isActive: true,
                        role: "EMPLOYEE"
                    }
                }
            });
        },

        update(id, data) {
            return db.employee.update({
                where: { id },
                data
            });
        },

        setActive(id, isActive) {
            return db.employee.update({
                where: { id },
                data: { isActive }
            });
        }
    };
}

module.exports = { createEmployeeRepository };