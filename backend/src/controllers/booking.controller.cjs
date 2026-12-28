function toAppointmentDto(appointment) {
    const { id, ...fields } = appointment;

    return {
        appointmentId: id,
        ...fields
    };
}

function createBookingController(service) {
    return async function bookAppointment(req, res, next) {
        try {
            const appointment =
                await service.bookAppointment(
                    req.user,
                    req.body
                );

            return res.status(201).json(
                toAppointmentDto(appointment)
            );

        } catch (error) {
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
    };
}

module.exports = {
    createBookingController,
    toAppointmentDto
};