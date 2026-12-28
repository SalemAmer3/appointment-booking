const path = require("node:path");
const express = require("express");
const cors = require("cors");

const prisma = require("./config/prisma.cjs");

const {
    createAuthRepository
} = require("./repositories/auth.repository.cjs");

const {
    createServiceRepository
} = require("./repositories/service.repository.cjs");

const {
    createAuthService
} = require("./services/auth.service.cjs");

const {
    createAuthenticate
} = require("./middleware/auth.middleware.cjs");

const {
    getWorkingPeriod
} = require("./config/working-hours.cjs");

const {
    createAuthRouter
} = require("./routes/auth.routes.cjs");

const {
    createEmployeeAppointmentsRouter
} = require("./routes/employee-appointments.routes.cjs");

const {
    createAppointmentRouter
} = require("./routes/appointment.routes.cjs");

const {
    createServiceRouter
} = require("./routes/service.routes.cjs");

const {
    createAdminUsersRouter
} = require("./routes/admin-users.routes.cjs");

const {
    createAdminAppointmentsRouter
} = require("./routes/admin-appointments.routes.cjs");

function createApp({
    db = prisma,
    jwtSecret = process.env.JWT_SECRET
} = {}) {

    const app = express();

    app.disable("x-powered-by");

    app.use(cors({
        origin: [
            "http://localhost:5173",
            "http://127.0.0.1:5173"
        ]
    }));

    app.use(express.json({
        limit: "32kb"
    }));

    const authRepository =
        createAuthRepository(db);

    const authService =
        createAuthService(
            authRepository,
            jwtSecret
        );

    const authenticate =
        createAuthenticate(
            authRepository,
            jwtSecret
        );

    // Health Check
    app.get("/api/v1/health", (req, res) => {
        return res.status(200).json({
            status: "ok",
            service: "Appointment Booking API"
        });
    });

    // Authentication and Registration
    app.use(
        "/api/v1",
        createAuthRouter({
            express,
            service: authService,
            authenticate
        })
    );

    // Employee Appointments
    app.use(
        "/api/v1",
        createEmployeeAppointmentsRouter({
            express,
            authenticate,
            db
        })
    );

    // Availability and Customer Appointments
    app.use(
        "/api/v1",
        createAppointmentRouter({
            express,
            authenticate,
            db
        })
    );

    // Service Management
    app.use(
        "/api/v1",
        createServiceRouter({
            express,
            authenticate,
            repository: createServiceRepository(db)
        })
    );

    // Admin User and Employee Management
    app.use(
        "/api/v1",
        createAdminUsersRouter({
            express,
            authenticate,
            db
        })
    );

    // Admin Appointment Management
    app.use(
        "/api/v1",
        createAdminAppointmentsRouter({
            express,
            authenticate,
            getWorkingPeriod,
            db
        })
    );


    // Serve the production frontend
if (process.env.SERVE_FRONTEND === "true") {
    const frontendDist = path.resolve(
        __dirname,
        "../../frontend/dist"
    );

    app.use(express.static(frontendDist));

    app.use((req, res, next) => {
        if (
            !["GET", "HEAD"].includes(req.method) ||
            req.path === "/api" ||
            req.path.startsWith("/api/") ||
            path.extname(req.path)
        ) {
            return next();
        }

        return res.sendFile(
            path.join(frontendDist, "index.html")
        );
    });
}

    // 404 Middleware
    app.use((req, res) => {
        return res.status(404).json({
            error: {
                code: "NOT_FOUND",
                message: "Endpoint not found."
            }
        });
    });

    // Global Error Handler
    app.use((error, req, res, next) => {

        if (res.headersSent) {
            return next(error);
        }

        if (error.type === "entity.parse.failed") {
            return res.status(400).json({
                error: {
                    code: "INVALID_JSON",
                    message: "Invalid JSON body."
                }
            });
        }

        if (
            error.statusCode &&
            error.code &&
            error.statusCode >= 400 &&
            error.statusCode < 500
        ) {
            return res.status(error.statusCode).json({
                error: {
                    code: error.code,
                    message: error.message
                }
            });
        }

        console.error(error);

        return res.status(500).json({
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "An unexpected error occurred."
            }
        });
    });

    return app;
}

module.exports = {
    createApp
};