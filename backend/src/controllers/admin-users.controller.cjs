const {
    AdminUserError
} = require("../services/admin-users.service.cjs");

function handleError(error, res) {
    if (error instanceof AdminUserError) {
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

function createAdminUsersController(service) {
    return {
        async getUsers(req, res) {
            try {
                const result = await service.getUsers(
                    req.user
                );

                return res.status(200).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        },

        async createEmployee(req, res) {
            try {
                const result = await service.createEmployee(
                    req.user,
                    req.body
                );

                return res.status(201).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        },

        async updateUser(req, res) {
            try {
                const result = await service.updateUser(
                    req.user,
                    req.params.id,
                    req.body
                );

                return res.status(200).json(result);
            } catch (error) {
                return handleError(error, res);
            }
        }
    };
}

module.exports = {
    createAdminUsersController
};