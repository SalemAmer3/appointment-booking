function createAuthRouter({
    express,
    service,
    authenticate
}) {
    const router = express.Router();

    router.post(
        "/auth/register",
        async (req, res, next) => {
            try {
                const user =
                    await service.register(req.body);

                return res.status(201).json(user);

            } catch (error) {
                return next(error);
            }
        }
    );

    router.post(
        "/auth/login",
        async (req, res, next) => {
            try {
                const result =
                    await service.login(req.body);

                return res.status(200).json(result);

            } catch (error) {
                return next(error);
            }
        }
    );

    router.post(
        "/auth/logout",
        authenticate,
        (req, res) => {
            return res.status(200).json({
                message: "Logged out successfully."
            });
        }
    );

    return router;
}

module.exports = {
    createAuthRouter
};
