const {
    createServiceRepository
} = require("../repositories/service.repository.cjs");

const {
    createServiceManagementService
} = require("../services/service-management.service.cjs");

const {
    createServiceManagementController
} = require("../controllers/service-management.controller.cjs");

function createServiceRouter({
    express,
    authenticate,
    repository = createServiceRepository()
}) {
    if (typeof authenticate !== "function") {
        throw new Error("Authentication middleware is required");
    }

    const router = express.Router();

    const service =
        createServiceManagementService(repository);

    const controller =
        createServiceManagementController(service);

    router.get(
        "/services",
        controller.getServices
    );

    router.get(
        "/services/:serviceId",
        controller.getServiceById
    );

    router.post(
        "/admin/services",
        authenticate,
        controller.createService
    );

    router.patch(
        "/admin/services/:serviceId",
        authenticate,
        controller.updateService
    );

    return router;
}

module.exports = { createServiceRouter };