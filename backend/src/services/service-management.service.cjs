class ServiceError extends Error {
    constructor(code, message, statusCode) {
        super(message);
        this.name = "ServiceError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function validateId(id) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (typeof id !== "string" || !uuid.test(id)) {
        throw new ServiceError(
            "INVALID_ID",
            "Invalid service ID",
            400
        );
    }
}

function validateData(data, partial = false) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new ServiceError(
            "VALIDATION_ERROR",
            "Invalid request body",
            400
        );
    }

    const result = {};

    const allowed = [
        "name",
        "description",
        "durationMinutes",
        "isActive"
    ];

    for (const key of Object.keys(data)) {
        if (!allowed.includes(key)) {
            throw new ServiceError(
                "VALIDATION_ERROR",
                `Unknown field: ${key}`,
                400
            );
        }
    }

    if (!partial || "name" in data) {
        if (
            typeof data.name !== "string" ||
            !data.name.trim()
        ) {
            throw new ServiceError(
                "VALIDATION_ERROR",
                "Service name is required",
                400
            );
        }

        result.name = data.name.trim();
    }

    if (!partial || "durationMinutes" in data) {
        if (
            !Number.isInteger(data.durationMinutes) ||
            data.durationMinutes <= 0 ||
            data.durationMinutes > 2147483647
        ) {
            throw new ServiceError(
                "VALIDATION_ERROR",
                "Duration must be a positive integer",
                400
            );
        }

        result.durationMinutes = data.durationMinutes;
    }

    if ("description" in data) {
        if (
            data.description !== null &&
            typeof data.description !== "string"
        ) {
            throw new ServiceError(
                "VALIDATION_ERROR",
                "Invalid description",
                400
            );
        }

        result.description = data.description === null
            ? null
            : data.description.trim();
    }

    if ("isActive" in data) {
        if (typeof data.isActive !== "boolean") {
            throw new ServiceError(
                "VALIDATION_ERROR",
                "isActive must be a boolean",
                400
            );
        }

        result.isActive = data.isActive;
    }

    if (partial && Object.keys(result).length === 0) {
        throw new ServiceError(
            "VALIDATION_ERROR",
            "No fields provided for update",
            400
        );
    }

    return result;
}

function requireAdmin(user) {
    if (!user) {
        throw new ServiceError(
            "UNAUTHORIZED",
            "Authentication required",
            401
        );
    }

    if (user.role !== "ADMIN" || user.isActive === false) {
        throw new ServiceError(
            "FORBIDDEN",
            "Administrator access required",
            403
        );
    }
}

function createServiceManagementService(repository) {
    return {
        async getActiveServices() {
            return repository.findActiveServices();
        },

        async getServiceById(id) {
            validateId(id);

            const service = await repository.findById(id);

            if (!service || !service.isActive) {
                throw new ServiceError(
                    "SERVICE_NOT_FOUND",
                    "Service not found",
                    404
                );
            }

            return service;
        },

        async createService(user, data) {
            requireAdmin(user);

            const validated = validateData(data);

            return repository.create({
                ...validated,
                isActive: validated.isActive ?? true
            });
        },

       async updateService(user, id, data) {
    requireAdmin(user);
    validateId(id);

    const validated = validateData(data, true);

    try {
        return await repository.update(id, validated);
    } catch (error) {
        if (error.code === "P2025") {
            throw new ServiceError(
                "SERVICE_NOT_FOUND",
                "Service not found",
                404
            );
        }

        throw error;
    }
},

        async deactivateService(user, id) {
            requireAdmin(user);
            validateId(id);

            try {
                return await repository.deactivate(id);
            } catch (error) {
                if (error.code === "P2025") {
                    throw new ServiceError(
                        "SERVICE_NOT_FOUND",
                        "Service not found",
                        404
                    );
                }

                throw error;
            }
        }
    };
}

module.exports = {
    ServiceError,
    createServiceManagementService
};