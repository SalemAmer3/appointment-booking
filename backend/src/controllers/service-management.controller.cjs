const {
    ServiceError
} = require("../services/service-management.service.cjs");

function handleError(error, res) {
    if (error instanceof ServiceError) {
        return res.status(error.statusCode).json({
            error: {
                code: error.code,
                message: error.message
            }
        });
    }

    console.error(error);

    return res.status(500).json({
        error: {
            code: "INTERNAL_ERROR",
            message: "Internal server error"
        }
    });
}

function createServiceManagementController(service) {
    return {
        async getServices(req, res) {
            try {
                const result = await service.getActiveServices();

                return res.status(200).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        },

        async getServiceById(req, res) {
            try {
                const result = await service.getServiceById(
                    req.params.serviceId
                );

                return res.status(200).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        },

        async createService(req, res) {
            try {
                const result = await service.createService(
                    req.user,
                    req.body
                );

                return res.status(201).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        },

        async updateService(req, res) {
            try {
                const result = await service.updateService(
                    req.user,
                    req.params.serviceId,
                    req.body
                );

                return res.status(200).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        },

        async deactivateService(req, res) {
            try {
                const result = await service.deactivateService(
                    req.user,
                    req.params.serviceId
                );

                return res.status(200).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        }
    };
}

module.exports = {
    createServiceManagementController
};