const test = require("node:test");
const assert = require("node:assert/strict");

const base = process.env.TEST_API_URL;

if (
    !base ||
    !/^http:\/\/(127\.0\.0\.1|localhost):\d+\/api\/v1\/?$/.test(base)
) {
    throw new Error("Set TEST_API_URL to the local test API.");
}

async function request(method, path, body, token) {
    const response = await fetch(
        `${base.replace(/\/$/, "")}${path}`,
        {
            method,
            headers: {
                "Content-Type": "application/json",
                ...(token
                    ? { Authorization: `Bearer ${token}` }
                    : {})
            },
            ...(body !== undefined
                ? { body: JSON.stringify(body) }
                : {})
        }
    );

    return {
        status: response.status,
        body: await response.json()
    };
}

async function login(email, password) {
    assert.ok(email && password);

    const result = await request(
        "POST",
        "/auth/login",
        { email, password }
    );

    assert.equal(result.status, 200);
    assert.ok(result.body.token);

    return result.body.token;
}

test("Complete appointment system workflow", async () => {

    const customerToken = await login(
        process.env.TEST_CUSTOMER_EMAIL,
        process.env.TEST_CUSTOMER_PASSWORD
    );

    const employeeToken = await login(
        process.env.TEST_EMPLOYEE_EMAIL,
        process.env.TEST_EMPLOYEE_PASSWORD
    );

    const adminToken = await login(
        process.env.TEST_ADMIN_EMAIL,
        process.env.TEST_ADMIN_PASSWORD
    );

    console.log("PASS: Authentication for all three roles");

    const unauthorized = await request(
        "GET",
        "/appointments/me"
    );

    assert.equal(unauthorized.status, 401);

    const forbidden = await request(
        "GET",
        "/admin/users",
        undefined,
        customerToken
    );

    assert.equal(forbidden.status, 403);

    console.log("PASS: Authentication and role authorization");

    const services = await request(
        "GET",
        "/services"
    );

    assert.equal(services.status, 200);
    assert.ok(services.body.length > 0);

    console.log("PASS: Retrieve active services");

    const service = services.body[0];

    let slot;
    let date;

    for (let offset = 1; offset <= 14; offset++) {
        date = new Date(
            Date.now() + offset * 86400000
        ).toISOString().slice(0, 10);

        const availability = await request(
            "GET",
            `/availability?serviceId=${service.id}&date=${date}`
        );

        assert.equal(availability.status, 200);

        const slots = availability.body.slots || [];

        slot = slots.find(
            item => item.employeeId ===
                process.env.TEST_EMPLOYEE_ID
        );

        if (slot) break;
    }

    assert.ok(
        slot,
        "No available slot for the test employee."
    );

    console.log("PASS: Retrieve available appointment slots");

    const bookingData = {
        serviceId: service.id,
        employeeId: slot.employeeId,
        startAt: slot.startAt,
        notes: "System integration test"
    };

    let appointmentId;

    try {
        const booking = await request(
            "POST",
            "/appointments",
            bookingData,
            customerToken
        );

        assert.equal(booking.status, 201);
        assert.equal(booking.body.status, "PENDING");

        appointmentId = booking.body.appointmentId;

        assert.ok(appointmentId);

        console.log("PASS: Create appointment");

        const duplicate = await request(
            "POST",
            "/appointments",
            bookingData,
            customerToken
        );

        assert.equal(duplicate.status, 409);

        console.log("PASS: Prevent double booking");

        const customerAppointments = await request(
            "GET",
            "/appointments/me",
            undefined,
            customerToken
        );

        assert.equal(customerAppointments.status, 200);

        assert.ok(
            customerAppointments.body.some(
                item =>
                    (item.appointmentId || item.id) ===
                    appointmentId
            )
        );

        console.log("PASS: Customer appointments");

        const employeeAppointments = await request(
            "GET",
            "/employee/appointments",
            undefined,
            employeeToken
        );

        assert.equal(employeeAppointments.status, 200);

        assert.ok(
            employeeAppointments.body.some(
                item =>
                    (item.appointmentId || item.id) ===
                    appointmentId
            )
        );

        console.log("PASS: Employee appointments");

        const confirmation = await request(
            "PATCH",
            `/employee/appointments/${appointmentId}/status`,
            { status: "CONFIRMED" },
            employeeToken
        );

        assert.equal(confirmation.status, 200);
        assert.equal(confirmation.body.status, "CONFIRMED");

        console.log("PASS: State transition");

        const adminAppointments = await request(
            "GET",
            `/admin/appointments?employeeId=${slot.employeeId}&status=CONFIRMED`,
            undefined,
            adminToken
        );

        assert.equal(adminAppointments.status, 200);

        assert.ok(
            adminAppointments.body.some(
                item =>
                    (item.appointmentId || item.id) ===
                    appointmentId
            )
        );

        console.log("PASS: Admin appointment management");

        const cancellation = await request(
            "PATCH",
            `/appointments/${appointmentId}/cancel`,
            undefined,
            customerToken
        );

        assert.equal(cancellation.status, 200);
        assert.equal(cancellation.body.status, "CANCELLED");

        console.log("PASS: Appointment cancellation");

        appointmentId = null;

    } finally {
        if (appointmentId) {
            try {
                await request(
                    "PATCH",
                    `/appointments/${appointmentId}/cancel`,
                    undefined,
                    customerToken
                );
            } catch (error) {
                console.error("Test cleanup failed:", error.message);
            }
        }
    }
});