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
        async register(body) {
            if (
                !body ||
                typeof body !== "object" ||
                Array.isArray(body)
            ) {
                throw new AuthError(
                    "INVALID_REQUEST",
                    "Registration data is required.",
                    400
                );
            }

            const allowed = [
                "name",
                "email",
                "phone",
                "password"
            ];

            for (const key of Object.keys(body)) {
                if (!allowed.includes(key)) {
                    throw new AuthError(
                        "INVALID_FIELD",
                        "Unsupported registration field.",
                        400
                    );
                }
            }

            const name =
                typeof body.name === "string"
                    ? body.name.trim()
                    : "";

            const email =
                typeof body.email === "string"
                    ? body.email.trim().toLowerCase()
                    : "";

            const phone =
                typeof body.phone === "string"
                    ? body.phone.trim()
                    : "";

            const password = body.password;

            if (
                !name ||
                name.length > 100 ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
                email.length > 254 ||
                !/\d{7}/.test(phone.replace(/\D/g, "")) ||
                !/^\+?[0-9 ()-]{7,20}$/.test(phone) ||
                typeof password !== "string" ||
                password.length < 8 ||
                Buffer.byteLength(password) > 72
            ) {
                throw new AuthError(
                    "INVALID_REQUEST",
                    "Valid name, email, phone and password are required.",
                    400
                );
            }

            try {
                const passwordHash =
                    await bcrypt.hash(password, 12);

                return await repository.createCustomer({
                    name,
                    email,
                    phone,
                    passwordHash
                });

            } catch (error) {
                if (error.code === "P2002") {
                    throw new AuthError(
                        "EMAIL_ALREADY_EXISTS",
                        "Email is already registered.",
                        409
                    );
                }

                throw error;
            }
        },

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
