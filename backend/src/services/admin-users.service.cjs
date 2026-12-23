const bcrypt = require("bcryptjs");

class AdminUserError extends Error {
    constructor(code, message, statusCode) {
        super(message);
        this.name = "AdminUserError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function requireAdmin(user) {
    if (!user) {
        throw new AdminUserError(
            "UNAUTHORIZED",
            "Authentication required",
            401
        );
    }

    if (user.role !== "ADMIN" || user.isActive === false) {
        throw new AdminUserError(
            "FORBIDDEN",
            "Administrator access required",
            403
        );
    }
}

function validateId(id) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (typeof id !== "string" || !uuid.test(id)) {
        throw new AdminUserError(
            "INVALID_ID",
            "Invalid user ID",
            400
        );
    }
}

function validateEmployee(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new AdminUserError(
            "VALIDATION_ERROR",
            "Invalid request body",
            400
        );
    }

    const allowed = ["name", "email", "phone", "password"];

    if (Object.keys(data).some(key => !allowed.includes(key))) {
        throw new AdminUserError(
            "VALIDATION_ERROR",
            "Unknown employee field",
            400
        );
    }

    for (const field of allowed) {
        if (
            typeof data[field] !== "string" ||
            !data[field].trim()
        ) {
            throw new AdminUserError(
                "VALIDATION_ERROR",
                `${field} is required`,
                400
            );
        }
    }

    const email = data.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AdminUserError(
            "VALIDATION_ERROR",
            "Invalid email address",
            400
        );
    }

    if (
        data.password.length < 8 ||
        Buffer.byteLength(data.password, "utf8") > 72
    ) {
        throw new AdminUserError(
            "VALIDATION_ERROR",
            "Password must have at least 8 characters and at most 72 bytes",
            400
        );
    }

    return {
        name: data.name.trim(),
        email,
        phone: data.phone.trim(),
        password: data.password
    };
}

function createAdminUsersService({
    repositories,
    transaction,
    hashPassword = password => bcrypt.hash(password, 12)
}) {
    return {
        async getUsers(admin) {
            requireAdmin(admin);
            return repositories.users.findAll();
        },

        async createEmployee(admin, data) {
            requireAdmin(admin);

            const validated = validateEmployee(data);

            const passwordHash = await hashPassword(
                validated.password
            );

            try {
                return await transaction(async repos => {
                    const existing =
                        await repos.users.findByEmail(
                            validated.email
                        );

                    if (existing) {
                        throw new AdminUserError(
                            "EMAIL_ALREADY_EXISTS",
                            "Email already exists",
                            409
                        );
                    }

                    const user = await repos.users.create({
                        name: validated.name,
                        email: validated.email,
                        phone: validated.phone,
                        passwordHash,
                        role: "EMPLOYEE",
                        isActive: true
                    });

                    await repos.employees.create({
                        id: user.id,
                        isActive: true
                    });

                    return user;
                });
            } catch (error) {
                if (error.code === "P2002") {
                    throw new AdminUserError(
                        "EMAIL_ALREADY_EXISTS",
                        "Email already exists",
                        409
                    );
                }

                throw error;
            }
        },

        async updateUser(admin, id, data) {
            requireAdmin(admin);
            validateId(id);

            if (
                !data ||
                typeof data !== "object" ||
                Array.isArray(data) ||
                Object.keys(data).length !== 1 ||
                typeof data.isActive !== "boolean"
            ) {
                throw new AdminUserError(
                    "VALIDATION_ERROR",
                    "isActive must be a boolean",
                    400
                );
            }

            if (admin.id === id && !data.isActive) {
                throw new AdminUserError(
                    "SELF_DEACTIVATION",
                    "Cannot deactivate your own account",
                    400
                );
            }

            return transaction(async repos => {
                const user = await repos.users.findById(id);

                if (!user) {
                    throw new AdminUserError(
                        "USER_NOT_FOUND",
                        "User not found",
                        404
                    );
                }

                const updated = await repos.users.setActive(
                    id,
                    data.isActive
                );

                if (user.role === "EMPLOYEE") {
                    await repos.employees.setActive(
                        id,
                        data.isActive
                    );
                }

                return updated;
            });
        }
    };
}

module.exports = {
    AdminUserError,
    createAdminUsersService
};
