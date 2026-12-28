# Requirements Traceability Matrix (RTM)

## Simple Appointment Booking System

Phase: 3
Review issue: SAB-56

| Requirement | Jira Issue | Implementation | Test Case | Verification |
|---|---|---|---|---|
| FR-01 Registration | TBD | Authentication module | TC-01 | Pending |
| FR-02 Login | SAB-19 | JWT authentication | TC-02 | Pending |
| FR-03 Logout | TBD | Authentication module | TC-02 | Pending |
| FR-04 View Services | SAB-27 | service-management.service.cjs | TC-03 | Pending final API test |
| FR-05 Check Availability | SAB-21, SAB-56 | availability.controller.cjs | TC-04 | Database integration passed |
| FR-06 Available Slots | SAB-21, SAB-56 | availability.service.cjs | TC-04 | Database integration passed |
| FR-07 Book Appointment | SAB-22, SAB-56 | booking-integration.service.cjs | TC-05 | Database integration passed |
| FR-08 Initial Status | SAB-22, SAB-64 | booking.service.cjs, appointment.context.cjs | TC-05 | Passed |
| FR-09 Conflict Prevention | SAB-22, SAB-55, SAB-56 | booking.service.cjs, booking-integration.service.cjs | TC-05 | Concurrent booking test passed |
| FR-10 Customer Appointments | SAB-54, SAB-56 | customer-appointments.service.cjs | TC-06 | Database integration passed |
| FR-11 Cancel Appointment | SAB-54, SAB-64, SAB-56 | customer-appointments.service.cjs | TC-06 | Database integration passed |
| FR-12 Employee Schedule | SAB-25 | Employee module | TC-07 | Pending |
| FR-13 Update Status | SAB-26, SAB-64 | Employee module, State pattern | TC-07 | Pending final API test |
| FR-14 Manage Services | SAB-27, SAB-58 | service-management.service.cjs | TC-08 | Pending final verification |
| FR-15 Manage Employees | SAB-28, SAB-58 | admin-users.service.cjs | TC-09 | Pending final verification |
| FR-16 Manage Users | SAB-28, SAB-58 | admin-users.service.cjs | TC-09 | Pending final verification |
| FR-17 Manage Appointments | SAB-29, SAB-58 | Admin appointments module | TC-10 | Pending |
| FR-18 Validation | SAB-55, SAB-56, SAB-58 | Controllers and services | TC-11 | Partially verified |
| FR-19 Appointment Filtering | SAB-29, SAB-58 | Admin appointments module | TC-10 | Pending |

## Verified Results

- Booking database integration: 12 tests passed, 0 failed.
- Booking concurrent conflict prevention: passed.
- Appointment ownership and cancellation: passed.
- Appointment persistence in PostgreSQL: passed.

Evidence:
- Commit: 237a887
- Test file: backend/tests/integration/booking-prisma.test.cjs

## Final Review

Pending final authentication, employee, admin, frontend,
Docker Compose and end-to-end verification.