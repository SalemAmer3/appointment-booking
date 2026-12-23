
# State Design Pattern

## Jira Issue
SAB-64 - Implement State Design Pattern

## Pattern Type
Behavioral Design Pattern

## Problem
Appointments have multiple lifecycle states.
Each state allows different operations.
Managing all transitions using conditional statements
can increase complexity and reduce maintainability.

## Solution
The State Design Pattern encapsulates appointment
behavior inside separate state classes.

## Participants

- AppointmentContext: manages the current state.
- AppointmentState: defines common state behavior.
- PendingState: supports confirmation and cancellation.
- ConfirmedState: supports completion, cancellation,
  and marking an appointment as no-show.
- CancelledState: terminal state.
- CompletedState: terminal state.
- NoShowState: terminal state.

## Benefits

- Encapsulates state-specific behavior.
- Prevents invalid state transitions.
- Improves code maintainability.
- Reduces duplicated conditional logic.
- Supports the Open/Closed Principle.
- Improves testability.

## Implementation Files

- backend/src/patterns/state/appointment.state.cjs
- backend/src/patterns/state/appointment.context.cjs
- backend/tests/unit/appointment.state.test.cjs

## Testing

18 automated unit tests cover valid transitions,
invalid transitions, terminal states, and the
appointment lifecycle.

## Integration

The AppointmentContext is intended to be used by
customer cancellation, employee status updates,
and admin appointment management services.

API authorization, appointment timing restrictions,
database persistence, and concurrent updates must
be enforced by the corresponding application services.

Integration with these services is pending.
