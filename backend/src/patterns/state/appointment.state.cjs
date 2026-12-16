
const AppointmentStatus = Object.freeze({
    PENDING: "PENDING",
    CONFIRMED: "CONFIRMED",
    CANCELLED: "CANCELLED",
    COMPLETED: "COMPLETED",
    NO_SHOW: "NO_SHOW"
});

class InvalidStateTransitionError extends Error {
    constructor(currentState, action) {
        super(
            `Cannot ${action} an appointment in ${currentState} state.`
        );

        this.name = "InvalidStateTransitionError";
        this.code = "INVALID_STATE_TRANSITION";
        this.statusCode = 400;
    }
}

class AppointmentState {
    constructor(status) {
        this.status = status;
    }

    confirm() {
        throw new InvalidStateTransitionError(
            this.status,
            "confirm"
        );
    }

    cancel() {
        throw new InvalidStateTransitionError(
            this.status,
            "cancel"
        );
    }

    complete() {
        throw new InvalidStateTransitionError(
            this.status,
            "complete"
        );
    }

    markNoShow() {
        throw new InvalidStateTransitionError(
            this.status,
            "mark as no-show"
        );
    }
}

class PendingState extends AppointmentState {
    constructor() {
        super(AppointmentStatus.PENDING);
    }

    confirm() {
        return new ConfirmedState();
    }

    cancel() {
        return new CancelledState();
    }
}

class ConfirmedState extends AppointmentState {
    constructor() {
        super(AppointmentStatus.CONFIRMED);
    }

    cancel() {
        return new CancelledState();
    }

    complete() {
        return new CompletedState();
    }

    markNoShow() {
        return new NoShowState();
    }
}

class CancelledState extends AppointmentState {
    constructor() {
        super(AppointmentStatus.CANCELLED);
    }
}

class CompletedState extends AppointmentState {
    constructor() {
        super(AppointmentStatus.COMPLETED);
    }
}

class NoShowState extends AppointmentState {
    constructor() {
        super(AppointmentStatus.NO_SHOW);
    }
}

module.exports = {
    AppointmentStatus,
    InvalidStateTransitionError,
    AppointmentState,
    PendingState,
    ConfirmedState,
    CancelledState,
    CompletedState,
    NoShowState
};
