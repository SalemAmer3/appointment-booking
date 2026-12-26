const jwt = require("jsonwebtoken");

const {
    validateSecret
} = require("../services/auth.service.cjs");

function unauthorized(res) {
    return res.status(401).json({
        error: {
            code: "UNAUTHORIZED",
            message: "Valid authentication is required."
        }
    });
}

function createAuthenticate(repository, jwtSecret) {
    validateSecret(jwtSecret);

    return async function authenticate(req, res, next) {
        const header = req.headers.authorization;

        if (typeof header !== "string") {
            return unauthorized(res);
        }

        const match = /^Bearer\s+(\S+)$/i.exec(header);

        if (!match) {
            return unauthorized(res);
        }

        let payload;

        try {
            payload = jwt.verify(
                match[1],
                jwtSecret,
                {
                    algorithms: ["HS256"],
                    issuer: "appointment-booking",
                    audience: "appointment-booking-api"
                }
            );
        } catch {
            return unauthorized(res);
        }

        if (
            !payload ||
            typeof payload.sub !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.sub)
        ) {
            return unauthorized(res);
        }

        try {
            const user =
                await repository.findById(payload.sub);

            if (!user || !user.isActive) {
                return unauthorized(res);
            }

            req.user = user;

            return next();

        } catch (error) {
            return next(error);
        }
    };
}

function requireRole(...roles) {
    return function authorize(req, res, next) {
        if (!req.user) {
            return unauthorized(res);
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                error: {
                    code: "FORBIDDEN",
                    message: "Insufficient permissions."
                }
            });
        }

        return next();
    };
}

module.exports = {
    createAuthenticate,
    requireRole
};
