const { createEmployeeAppointmentsRouter } = require("./routes/employee-appointments.routes.cjs");
const express = require("express");
const cors = require("cors");

const prisma = require("./config/prisma.cjs");

const {
    createAuthRepository
} = require("./repositories/auth.repository.cjs");

const {
    createAuthService
} = require("./services/auth.service.cjs");

const {
    createAuthenticate
} = require("./middleware/auth.middleware.cjs");

const {
    createAuthRouter
} = require("./routes/auth.routes.cjs");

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

    app.get("/api/v1/health", (req, res) => {
        return res.status(200).json({
            status: "ok",
            service: "Appointment Booking API"
        });
    });

    app.use(
        "/api/v1",
        createAuthRouter({
            express,
            service: authService,
            authenticate
        })
    );

    app.use("/api/v1", createEmployeeAppointmentsRouter({ express, authenticate, db }));
    // Other application routers will be mounted here.

    app.use((req, res) => {
        return res.status(404).json({
            error: {
                code: "NOT_FOUND",
                message: "Endpoint not found."
            }
        });
    });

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
