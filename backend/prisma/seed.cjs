const prisma = require("../src/config/prisma.cjs");
const bcrypt = require("bcryptjs");

async function main() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Demo seed is disabled in production");
    }

    const passwordHash = await bcrypt.hash(
        "DemoPassword123!",
        12
    );

    await prisma.$transaction(async (tx) => {
        const users = [
            {
                name: "System Admin",
                email: "admin@example.com",
                phone: "0590000001",
                role: "ADMIN"
            },
            {
                name: "Employee One",
                email: "employee1@example.com",
                phone: "0590000002",
                role: "EMPLOYEE"
            },
            {
                name: "Employee Two",
                email: "employee2@example.com",
                phone: "0590000003",
                role: "EMPLOYEE"
            },
            {
                name: "Customer One",
                email: "customer1@example.com",
                phone: "0590000004",
                role: "CUSTOMER"
            },
            {
                name: "Customer Two",
                email: "customer2@example.com",
                phone: "0590000005",
                role: "CUSTOMER"
            }
        ];

        const records = {};

        for (const data of users) {
            const user = await tx.user.upsert({
                where: { email: data.email },
                update: {},
                create: {
                    ...data,
                    passwordHash,
                    isActive: true
                }
            });

            if (user.role !== data.role) {
                throw new Error(
                    `Unexpected role for ${data.email}`
                );
            }

            records[data.email] = user;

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

        const startAt = new Date();
        startAt.setUTCDate(startAt.getUTCDate() + 7);
        startAt.setUTCHours(8, 0, 0, 0);

        const endAt = new Date(
            startAt.getTime() + 30 * 60 * 1000
        );

        const appointments = [
            {
                id: "20000000-0000-4000-8000-000000000001",
                customerId: records["customer1@example.com"].id,
                employeeId: records["employee1@example.com"].id,
                status: "PENDING"
            },
            {
                id: "20000000-0000-4000-8000-000000000002",
                customerId: records["customer2@example.com"].id,
                employeeId: records["employee2@example.com"].id,
                status: "CONFIRMED"
            }
        ];

        for (const data of appointments) {
            await tx.appointment.upsert({
                where: { id: data.id },
                update: {},
                create: {
                    ...data,
                    serviceId: services[0].id,
                    startAt,
                    endAt,
                    notes: "Demo appointment"
                }
            });
        }
    });

    console.log("Database seeded successfully");

    console.table({
        users: await prisma.user.count(),
        employees: await prisma.employee.count(),
        services: await prisma.service.count(),
        appointments: await prisma.appointment.count()
    });
}

main()
    .catch(error => {
        console.error("Seed failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });