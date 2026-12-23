const {
    isValidDate
} = require("../controllers/availability.controller.cjs");

const WORKING_DAYS = [0, 1, 2, 3, 4];

function getWorkingPeriod(employeeId, date) {
    if (!employeeId || !isValidDate(date)) {
        return null;
    }

    const day = new Date(`${date}T00:00:00Z`);

    if (!WORKING_DAYS.includes(day.getUTCDay())) {
        return null;
    }

    return {
        start: `${date}T08:00:00.000Z`,
        end: `${date}T16:00:00.000Z`
    };
}

module.exports = {
    getWorkingPeriod
};