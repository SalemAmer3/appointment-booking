const prisma = require("../config/prisma.cjs");

function createAuthRepository(db = prisma) {
    return {
        createCustomer(data) {
            return db.user.create({
                data: {
                    name: data.name,
                    email: data.email,
                    phone: data.phone,
                    passwordHash: data.passwordHash,
                    role: "CUSTOMER",
                    isActive: true
                },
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
        },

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
