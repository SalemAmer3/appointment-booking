
function createMockRepository() {
    const services = [
        {
            id: "svc-1",
            name: "Consultation",
            durationMinutes: 30,
            isActive: true
        },
        {
            id: "svc-2",
            name: "Inactive Service",
            durationMinutes: 60,
            isActive: false
        }
    ];

    const employees = [
        {
            id: "emp-1",
            isActive: true
        },
        {
            id: "emp-2",
            isActive: true
        },
        {
            id: "emp-3",
            isActive: false
        }
    ];

    return {
        async findServiceById(id) {
            return services.find(
                service => service.id === id
            ) || null;
        },

        async findActiveEmployees() {
            return employees.filter(
                employee => employee.isActive
            );
        },

        async getWorkingPeriod(employeeId, date) {
            return {
                start: `${date}T09:00:00Z`,
                end: `${date}T11:00:00Z`
            };
        },

        async findAppointments(employeeId, start, end) {
            const date = start.slice(0, 10);

            if (employeeId === "emp-1") {
                return [
                    {
                        employeeId: "emp-1",
                        startAt: `${date}T09:30:00Z`,
                        endAt: `${date}T10:00:00Z`,
                        status: "CONFIRMED"
                    }
                ];
            }

            return [];
        }
    };
}

module.exports = {
    createMockRepository
};

