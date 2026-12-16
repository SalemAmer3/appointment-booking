
function createCustomerAppointmentsController(service) {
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
        async getMyAppointments(req, res, next) {
            try {
                const appointments =
                    await service.getMyAppointments(req.user);

                return res.status(200).json(appointments);

            } catch (error) {
                return handleError(error, res, next);
            }
        },

        async cancelAppointment(req, res, next) {
            try {
                const appointment =
                    await service.cancelAppointment(
                        req.user,
                        req.params.id
                    );

                return res.status(200).json(appointment);

            } catch (error) {
                return handleError(error, res, next);
            }
        }
    };
}

module.exports = {
    createCustomerAppointmentsController
};
