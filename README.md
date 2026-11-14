# Simple Appointment Booking System

A web-based appointment booking system for small businesses. Customers can register, browse services, check available time slots, and book or cancel appointments. Employees manage their assigned appointments, and administrators manage users, employees, services, and appointments.

> **Course:** Software Engineering Laboratory — Track B: Web Application
> **Current phase:** Phase 2 – Requirements Analysis, Architecture & Management Setup
> Implementation starts in Phase 3. The APIs described in `docs/` are planned contracts, not live endpoints.

## Team

| Member | Student ID | Section | Role |
|---|---|---|---|
| Salem Amer Al-Taweel | 241056 | 2 | Team Leader / Spokesperson |
| Mohammad Mousa Al-Hawamdeh | 241174 | 2 | Member |
| Hanan Attoun | 257008 | 1 | Member |
| Ameer Khamayseh | 241136 | 2 | Member |

## Repository Structure

```
appointment-booking-system/
├── frontend/                 # Web client (Phase 3)
├── backend/                  # REST API + business logic (Phase 3)
├── docs/
│   ├── SRS.pdf               # Software Requirements Specification (Phase 2)
│   ├── Phase1-Project-Proposal.pdf
│   ├── diagrams/             # Use case, architecture, ERD
│   └── api-specification/    # OpenAPI 3 contract (planned endpoints)
├── README.md
└── .gitignore
```

## Main Features

- Customer registration, login, and logout (JWT authentication)
- Browse active services (name, description, duration)
- Check available time slots by service and date
- Book appointments with server-side conflict prevention (new appointments start as `PENDING`)
- Customers view and cancel their own appointments
- Employees view assigned appointments and update their status
- Administrators manage services, users/employees, and all appointments

## Architecture

Layered client-server architecture: **Frontend (responsive web UI) ⇄ Backend (REST API, auth, business rules) ⇄ Relational database**.

| Diagram | File |
|---|---|
| Use Case Diagram | [`docs/diagrams/use-case-diagram.png`](docs/diagrams/use-case-diagram.png) |
| High-Level Architecture | [`docs/diagrams/architecture-diagram.png`](docs/diagrams/architecture-diagram.png) |
| Entity Relationship Diagram | [`docs/diagrams/erd.png`](docs/diagrams/erd.png) |

## API

Base path: `/api/v1` — JSON over HTTPS, protected endpoints use `Authorization: Bearer <JWT>`.
Full contract: [`docs/api-specification/openapi.yaml`](docs/api-specification/openapi.yaml) (open it in [Swagger Editor](https://editor.swagger.io)).

## Git Workflow

- Every member commits and pushes with their **own** GitHub account.
- No direct pushes to `main` during implementation; use feature branches and pull requests.
- Branch names include the Jira key, e.g. `feature/SAB-05-book-appointment`.
- Write clear commit messages, e.g. `SAB-05: add booking conflict check`.

## Project Management

Tracked in Jira (project key **SAB**) using Scrum sprints with Fibonacci story points.
