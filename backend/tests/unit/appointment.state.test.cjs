
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    AppointmentContext
} = require(
    "../../src/patterns/state/appointment.context.cjs"
);

const {
    AppointmentStatus,
    InvalidStateTransitionError
} = require(
    "../../src/patterns/state/appointment.state.cjs"
);

test("New appointment starts as PENDING", () => {
    const appointment = new AppointmentContext();

    assert.equal(
        appointment.getStatus(),
        AppointmentStatus.PENDING
    );
});

test("Pending appointment can be confirmed", () => {
    const appointment = new AppointmentContext();

    assert.equal(
        appointment.confirm(),
        AppointmentStatus.CONFIRMED
    );
});

test("Pending appointment can be cancelled", () => {
    const appointment = new AppointmentContext();

    assert.equal(
        appointment.cancel(),
        AppointmentStatus.CANCELLED
    );
});

test("Pending appointment cannot be completed", () => {
    const appointment = new AppointmentContext();

    assert.throws(
        () => appointment.complete(),
        InvalidStateTransitionError
    );
});

test("Pending appointment cannot be marked as no-show", () => {
    const appointment = new AppointmentContext();

    assert.throws(
        () => appointment.markNoShow(),
        InvalidStateTransitionError
    );
});

test("Confirmed appointment can be completed", () => {
    const appointment = new AppointmentContext(
        AppointmentStatus.CONFIRMED
    );

    assert.equal(
        appointment.complete(),
        AppointmentStatus.COMPLETED
    );
});

test("Confirmed appointment can be cancelled", () => {
    const appointment = new AppointmentContext(
        AppointmentStatus.CONFIRMED
    );

    assert.equal(
        appointment.cancel(),
        AppointmentStatus.CANCELLED
    );
});

test("Confirmed appointment can be marked as no-show", () => {
    const appointment = new AppointmentContext(
        AppointmentStatus.CONFIRMED
    );

    assert.equal(
        appointment.markNoShow(),
        AppointmentStatus.NO_SHOW
    );
});

test("Confirmed appointment cannot be confirmed again", () => {
    const appointment = new AppointmentContext(
        AppointmentStatus.CONFIRMED
    );

    assert.throws(
        () => appointment.confirm(),
        InvalidStateTransitionError
    );
});

test("Cancelled appointment cannot be confirmed", () => {
    const appointment = new AppointmentContext(
        AppointmentStatus.CANCELLED
    );

    assert.throws(
        () => appointment.confirm(),
        InvalidStateTransitionError
    );
});

test("Completed appointment cannot be cancelled", () => {
    const appointment = new AppointmentContext(
        AppointmentStatus.COMPLETED
    );

    assert.throws(
        () => appointment.cancel(),
        InvalidStateTransitionError
    );
});

test("No-show appointment cannot be completed", () => {
    const appointment = new AppointmentContext(
        AppointmentStatus.NO_SHOW
    );

    assert.throws(
        () => appointment.complete(),
        InvalidStateTransitionError
    );
});

test("Supports complete appointment lifecycle", () => {
    const appointment = new AppointmentContext();

    appointment.confirm();
    appointment.complete();

    assert.equal(
        appointment.getStatus(),
        AppointmentStatus.COMPLETED
    );
});

test("Rejects unknown initial status", () => {
    assert.throws(
        () => new AppointmentContext("UNKNOWN"),
        { code: "INVALID_STATUS" }
    );
});

test("Supports transitionTo method", () => {
    const appointment = new AppointmentContext();

    assert.equal(
        appointment.transitionTo("CONFIRMED"),
        AppointmentStatus.CONFIRMED
    );
});

test("Rejects invalid target status", () => {
    const appointment = new AppointmentContext();

    assert.throws(
        () => appointment.transitionTo("UNKNOWN"),
        { code: "INVALID_STATUS" }
    );
});

test("Failed transition preserves current state", () => {
    const appointment = new AppointmentContext();

    assert.throws(
        () => appointment.complete(),
        InvalidStateTransitionError
    );

    assert.equal(
        appointment.getStatus(),
        AppointmentStatus.PENDING
    );
});

test("Terminal states reject all transitions", () => {
    const terminalStates = [
        AppointmentStatus.CANCELLED,
        AppointmentStatus.COMPLETED,
        AppointmentStatus.NO_SHOW
    ];

    const actions = [
        "confirm",
        "cancel",
        "complete",
        "markNoShow"
    ];

    for (const status of terminalStates) {
        for (const action of actions) {
            const appointment =
                new AppointmentContext(status);

            assert.throws(
                () => appointment[action](),
                InvalidStateTransitionError
            );

            assert.equal(
                appointment.getStatus(),
                status
            );
        }
    }
});

