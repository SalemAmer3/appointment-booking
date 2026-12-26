const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_OPTIONS = {
    algorithm: "HS256",
    expiresIn: "1h",
    issuer: "appointment-booking",
    audience: "appointment-booking-api"
};

class AuthError extends Error {
    constructor(code, message, statusCode) {
        super(message);

        this.name = "AuthError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function validateSecret(secret) {
    if (
        typeof secret !== "string" ||
        Buffer.byteLength(secret) < 32
    ) {
        throw new Error(
            "JWT_SECRET must contain at least 32 bytes."
        );
    }
}

function createAuthService(repository, jwtSecret) {
    validateSecret(jwtSecret);

    return {
        async login(body) {
            const email =
                typeof body?.email === "string"
                    ? body.email.trim().toLowerCase()
                    : "";

            const password = body?.password;

            if (
                !email ||
                typeof password !== "string" ||
                !password ||
                Buffer.byteLength(password) > 72
            ) {
                throw new AuthError(
                    "INVALID_REQUEST",
                    "Valid email and password are required.",
                    400
                );
            }

            const user =
                await repository.findByEmail(email);

            if (
                !user ||
                !user.isActive ||
                !(await bcrypt.compare(
                    password,
                    user.passwordHash
                ))
            ) {
                throw new AuthError(
                    "INVALID_CREDENTIALS",
                    "Invalid email or password.",
                    401
                );
            }

            const token = jwt.sign(
                {
                    sub: user.id,
                    role: user.role
                },
                jwtSecret,
                JWT_OPTIONS
            );

            const {
                passwordHash,
                ...safeUser
            } = user;

            return {
                token,
                user: safeUser
            };
        }
    };
}

module.exports = {
    AuthError,
    validateSecret,
    createAuthService
};
