
const {
    AppointmentStatus,
    PendingState,
    ConfirmedState,
    CancelledState,
    CompletedState,
    NoShowState
} = require("./appointment.state.cjs");

const stateClasses = Object.freeze({
    [AppointmentStatus.PENDING]: PendingState,
    [AppointmentStatus.CONFIRMED]: ConfirmedState,
    [AppointmentStatus.CANCELLED]: CancelledState,
    [AppointmentStatus.COMPLETED]: CompletedState,
    [AppointmentStatus.NO_SHOW]: NoShowState
});

class AppointmentContext {
    #state;

    constructor(status = AppointmentStatus.PENDING) {
        if (!Object.hasOwn(stateClasses, status)) {
            const error = new Error(
                `Unknown appointment status: ${status}`
            );

            error.code = "INVALID_STATUS";
            error.statusCode = 400;

            throw error;
        }

        const StateClass = stateClasses[status];

        this.#state = new StateClass();
    }

    getStatus() {
        return this.#state.status;
    }

    confirm() {
        this.#state = this.#state.confirm();
        return this.getStatus();
    }

    cancel() {
        this.#state = this.#state.cancel();
        return this.getStatus();
    }

    complete() {
        this.#state = this.#state.complete();
        return this.getStatus();
    }

    markNoShow() {
        this.#state = this.#state.markNoShow();
        return this.getStatus();
    }

    transitionTo(targetStatus) {
        switch (targetStatus) {
            case AppointmentStatus.CONFIRMED:
                return this.confirm();

            case AppointmentStatus.CANCELLED:
                return this.cancel();

            case AppointmentStatus.COMPLETED:
                return this.complete();

            case AppointmentStatus.NO_SHOW:
                return this.markNoShow();

            default: {
                const error = new Error(
                    `Invalid target status: ${targetStatus}`
                );

                error.code = "INVALID_STATUS";
                error.statusCode = 400;

                throw error;
            }
        }
    }
}

module.exports = {
    AppointmentContext
};
