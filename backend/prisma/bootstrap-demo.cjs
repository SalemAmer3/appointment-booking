const prisma = require("../src/config/prisma.cjs");
const bcrypt = require("bcryptjs");

async function main() {
    if (process.env.BOOTSTRAP_DEMO !== "true") {
        return;
    }

    if (process.env.NODE_ENV !== "production") {
        throw new Error("Cloud bootstrap requires production environment");
    }

    const users = [
        {
            name: "Demo Admin",
            email: process.env.DEMO_ADMIN_EMAIL,
            password: process.env.DEMO_ADMIN_PASSWORD,
            phone: "0590000011",
            role: "ADMIN"
        },
        {
            name: "Demo Employee",
            email: process.env.DEMO_EMPLOYEE_EMAIL,
            password: process.env.DEMO_EMPLOYEE_PASSWORD,
            phone: "0590000012",
            role: "EMPLOYEE"
        },
        {
            name: "Demo Customer",
            email: process.env.DEMO_CUSTOMER_EMAIL,
            password: process.env.DEMO_CUSTOMER_PASSWORD,
            phone: "0590000013",
            role: "CUSTOMER"
        }
    ];

    for (const user of users) {
        if (!user.email || !user.password ||
            user.password.length < 16 ||
            Buffer.byteLength(user.password, "utf8") > 72) {
            throw new Error("Missing or invalid demo credentials");
        }

        user.email = user.email.trim().toLowerCase();
    }

    if (
        new Set(users.map(user => user.email)).size !== users.length ||
        new Set(users.map(user => user.password)).size !== users.length
    ) {
        throw new Error("Demo accounts must have distinct credentials");
    }

    for (const data of users) {
    data.passwordHash = await bcrypt.hash(
        data.password,
        12
    );
}

    await prisma.$transaction(async (tx) => {
        for (const data of users) {
            

            const user = await tx.user.upsert({
                where: { email: data.email },
                update: {},
                create: {
                    name: data.name,
                    email: data.email,
                    phone: data.phone,
                    role: data.role,
                    passwordHash: data.passwordHash,
                    isActive: true
                }
            });

            if (user.role !== data.role) {
                throw new Error("Unexpected role for existing demo account");
            }

            if (process.env.DEMO_RESET_PASSWORDS === "true") {
    if (
        user.name !== data.name ||
        user.phone !== data.phone
    ) {
        throw new Error("Account is not a managed demo account");
    }

    await tx.user.update({
        where: { id: user.id },
        data: {
            passwordHash: data.passwordHash,
            isActive: true
        }
    });
}

            if (data.role === "EMPLOYEE") {
                await tx.employee.upsert({
                    where: { id: user.id },
                    update: {},
                    create: {
                        id: user.id,
                        isActive: true
                    }
                });
            }
        }

        const services = [
            {
                id: "10000000-0000-4000-8000-000000000001",
                name: "General Consultation",
                description: "General consultation service",
                durationMinutes: 30
            },
            {
                id: "10000000-0000-4000-8000-000000000002",
                name: "Follow-up Appointment",
                description: "Follow-up consultation",
                durationMinutes: 20
            },
            {
                id: "10000000-0000-4000-8000-000000000003",
                name: "Extended Consultation",
                description: "Extended consultation service",
                durationMinutes: 60
            }
        ];

        for (const data of services) {
            await tx.service.upsert({
                where: { id: data.id },
                update: {},
                create: {
                    ...data,
                    isActive: true
                }
            });
        }
    }, {
    maxWait: 10000,
    timeout: 30000
});

    console.log("Cloud demo initialized successfully");
}

main()
    .catch(error => {
        console.error("Cloud demo initialization failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());