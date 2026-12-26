const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { createAuthService } = require("../../src/services/auth.service.cjs");
const { createAuthenticate, requireRole } = require("../../src/middleware/auth.middleware.cjs");
const jwt = require("jsonwebtoken");

const key = randomUUID();
const user = { id: randomUUID(), role: "EMPLOYEE", isActive: true };
const token = jwt.sign({ sub: user.id, role: "ADMIN" }, key, {
    issuer: "appointment-booking", audience: "appointment-booking-api", expiresIn: "1h"
});
const res = { status: code => ({ json: () => code }) };

async function run(header, currentUser) {
    const authenticate = createAuthenticate({ findById: async () => currentUser }, key);
    const req = { headers: { authorization: header } };
    return authenticate(req, res, () => req.user);
}

test("Database role takes precedence over token role", async () => {
    assert.deepEqual(await run("Bearer " + token, user), user);
});
test("Disabled accounts cannot reuse signed tokens", async () => {
    assert.equal(await run("Bearer " + token, { ...user, isActive: false }), 401);
});
test("Deleted accounts cannot reuse signed tokens", async () => {
    assert.equal(await run("Bearer " + token, null), 401);
});
test("Malformed authorization is rejected", async () => {
    for (const header of [undefined, "Basic ABC", "Bearer invalid"]) {
        assert.equal(await run(header, user), 401);
    }
});
test("Each role is limited to permitted routes", () => {
    const roles = ["CUSTOMER", "ADMIN", "EMPLOYEE"];
    for (const role of roles) {
        for (const allowed of roles) {
            assert.equal(requireRole(allowed)({ user: { role } }, res, () => 200),
                role === allowed ? 200 : 403);
        }
    }
});
test("Registration refuses privileged fields and invalid input before writing", async () => {
    const service = createAuthService({}, key);
    const data = { name: "Test", email: "test@example.org", phone: "0591111111", password: "example123" };
    for (const invalid of [{role:"ADMIN"}, {isActive:true}, {phone:"-------"}, {email:"invalid"}, {password:"x"}]) {
        await assert.rejects(service.register({...data, ...invalid}), {statusCode:400});
    }
});
