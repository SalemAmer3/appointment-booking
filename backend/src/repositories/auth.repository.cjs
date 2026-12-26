const prisma = require("../config/prisma.cjs");

function createAuthRepository(db = prisma) {
    return {
        findByEmail(email) {
            return db.user.findUnique({
                where: { email },

                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    role: true,
                    isActive: true,
                    passwordHash: true,
                    createdAt: true
                }
            });
        },

        findById(id) {
            return db.user.findUnique({
                where: { id },

                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    role: true,
                    isActive: true,
                    createdAt: true
                }
            });
        }
    };
}

module.exports = {
    createAuthRepository
};
