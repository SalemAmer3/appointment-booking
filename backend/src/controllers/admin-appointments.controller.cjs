function createAdminAppointmentsController(service) {
    function handleError(error, res, next) {
        if (error.statusCode && error.code) {
            return res.status(error.statusCode).json({
                error: {
                    code: error.code,
                    message: error.message
                }
            });
        }

        return next(error);
    }

    return {
        async getAppointments(req, res, next) {
            try {
                const result =
                    await service.getAppointments(
                        req.user,
                        req.query
                    );

                return res.status(200).json(result);

            } catch (error) {
                return handleError(error, res, next);
            }
        },

        async updateAppointment(req, res, next) {
            try {
                const result =
                    await service.updateAppointment(
                        req.user,
                        req.params.id,
                        req.body
                    );

                return res.status(200).json(result);

            } catch (error) {
                return handleError(error, res, next);
            }
        }
    };
}

module.exports = {
    createAdminAppointmentsController
};