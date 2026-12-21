const prisma = require("../config/prisma.cjs");

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    phone: true,
    role: true,
    isActive: true,
    createdAt: true
};

function createUserRepository(db = prisma) {
    return {
        create(data) {
            return db.user.create({
                data,
                select: publicUserSelect
            });
        },

        findById(id) {
            return db.user.findUnique({
                where: { id },
                select: publicUserSelect
            });
        },

        findByEmail(email) {
            return db.user.findUnique({
                where: { email }
            });
        },

        findAll(filters = {}) {
            return db.user.findMany({
                where: filters,
                select: publicUserSelect,
                orderBy: {
                    createdAt: "desc"
                }
            });
        },

        update(id, data) {
            return db.user.update({
                where: { id },
                data,
                select: publicUserSelect
            });
        },

        setActive(id, isActive) {
            return db.user.update({
                where: { id },
                data: { isActive },
                select: publicUserSelect
            });
        }
    };
}

module.exports = { createUserRepository };