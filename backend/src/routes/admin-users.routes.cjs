const prisma = require("../config/prisma.cjs");

const {
    createRepositories
} = require("../repositories/index.cjs");

const {
    createAdminUsersService
} = require("../services/admin-users.service.cjs");

const {
    createAdminUsersController
} = require("../controllers/admin-users.controller.cjs");

function createAdminUsersRouter({
    express,
    authenticate,
    db = prisma
}) {
    if (typeof authenticate !== "function") {
        throw new Error(
            "Authentication middleware is required"
        );
    }

    const router = express.Router();

    const service = createAdminUsersService({
        repositories: createRepositories(db),

        transaction: callback =>
            db.$transaction(tx =>
                callback(createRepositories(tx))
            )
    });

    const controller =
        createAdminUsersController(service);

    router.get(
        "/admin/users",
        authenticate,
        controller.getUsers
    );

    router.post(
        "/admin/employees",
        authenticate,
        controller.createEmployee
    );

    router.patch(
        "/admin/users/:id",
        authenticate,
        controller.updateUser
    );

    return router;
}

module.exports = {
    createAdminUsersRouter
};