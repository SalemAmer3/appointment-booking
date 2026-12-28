# Requirements Traceability Matrix (RTM)

**Project:** Simple Appointment Booking System

**Phase:** Phase 3 — Implementation, Integration and Testing

**Prepared by:** Salem Amer Al-Taweel — Project Manager

**Jira Issue:** SAB-56

## 1. Purpose

This document maps the approved Phase 2 functional requirements to the actual Jira implementation issues, use cases, and testing activities.

## 2. Functional Requirements Traceability

| Requirement | Description | User Story | Use Case | Jira Issue | Test Case | Status |
|---|---|---|---|---|---|---|
| FR-01 | Customer registration | US-01 | UC-01 | SAB-19 | TC-01 | Pending verification |
| FR-02 | User login | US-02 | UC-02 | SAB-19 | TC-02 | Pending verification |
| FR-03 | User logout | US-02 | UC-02 | SAB-19 | TC-02 | Pending verification |
| FR-04 | Browse active services | US-03 | UC-03 | SAB-27 | TC-03 | Pending verification |
| FR-05 | Check appointment availability | US-04 | UC-04 | SAB-21 | TC-04 | Unit tested |
| FR-06 | Generate available slots | US-04 | UC-04 | SAB-21 | TC-04 | Unit tested |
| FR-07 | Create appointment | US-05 | UC-05 | SAB-22 | TC-05 | Logic tested |
| FR-08 | Prevent conflicting bookings | US-05 | UC-05 | SAB-22 | TC-05 | Logic tested |
| FR-09 | Set initial appointment status | US-05 | UC-05 | SAB-22, SAB-64 | TC-05 | Unit tested |
| FR-10 | View own appointments | US-06 | UC-06 | SAB-54 | TC-06 | Unit tested |
| FR-11 | Cancel own appointment | US-06 | UC-06 | SAB-54, SAB-64 | TC-06 | Unit tested |
| FR-12 | View assigned employee appointments | US-07 | UC-07 | SAB-25 | TC-07 | Pending verification |
| FR-13 | Update appointment status | US-07 | UC-07 | SAB-26, SAB-64 | TC-07 | Partial |
| FR-14 | Manage services | US-08 | UC-08 | SAB-27 | TC-08 | Pending verification |
| FR-15 | Manage employee accounts | US-09 | UC-09 | SAB-28 | TC-09 | Pending verification |
| FR-16 | Manage user accounts | US-09 | UC-09 | SAB-28 | TC-09 | Pending verification |
| FR-17 | Manage appointments | US-10 | UC-10 | SAB-29 | TC-10 | Pending verification |
| FR-18 | Input validation | US-01 to US-10 | All relevant use cases | Multiple issues | TC-11 | Partial |
| FR-19 | Optional appointment filters | US-10 | UC-10 | SAB-29 | TC-10 | Optional / Pending |

## 3. Supporting Technical Issues

| Jira Issue | Description | Status |
|---|---|---|
| SAB-64 | State Design Pattern | Implemented and unit tested |
| SAB-55 | Booking Unit and Integration Tests | Unit and in-memory tests passed |
| SAB-56 | System Integration and RTM Review | In progress |

## 4. Testing Evidence

| Component | Tests | Passed | Failed |
|---|---:|---:|---:|
| Availability Service | 10 | 10 | 0 |
| Availability Controller | 10 | 10 | 0 |
| Booking Service | 15 | 15 | 0 |
| State Design Pattern | 18 | 18 | 0 |
| Customer Appointments | 24 | 24 | 0 |
| In-Memory Booking Workflow | 13 | 13 | 0 |
| Total | 90 | 90 | 0 |

## 5. Pending Verification

- Express API endpoint integration.
- JWT authentication and role-based access control.
- PostgreSQL database persistence.
- Prisma migrations and seed data.
- Atomic conflict prevention and concurrent booking.
- Employee and administrator workflows.
- Frontend integration.
- Docker Compose execution.
- Repository Design Pattern integration.
- Pull request approval and final merge.

## 6. Status Definitions

- **Unit tested:** Component-level automated tests passed.
- **Logic tested:** Business rules passed isolated or in-memory tests.
- **Partial:** Some implementation or testing is available.
- **Pending verification:** Implementation has not yet been verified.
- **Verified:** Implementation and required integration tests have passed.

## 7. Final Review

The RTM must be updated after the final system integration. No requirement should be marked as fully verified until its implementation and applicable tests have been reviewed.