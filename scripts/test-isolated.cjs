const { execFileSync } = require("node:child_process");
const { randomUUID, randomBytes } = require("node:crypto");
const id = "sab-test-" + randomUUID();
const password = randomBytes(32).toString("hex");
function docker(...args) {
    execFileSync("docker", args, {stdio:"inherit", cwd:require("node:path").join(__dirname,"..")});
}
docker("build", "-t", id, "./backend");
try {
    docker("run", "-d", "--rm", "--name", id, "--tmpfs", "/var/lib/postgresql/data",
        "-e", "POSTGRES_USER=appointment_user", "-e", "POSTGRES_PASSWORD=" + password,
        "-e", "POSTGRES_DB=appointment_booking_test", "postgres:16");
    try {
        docker("exec", id, "sh", "-ec", "for i in $(seq 1 60); do pg_isready -h 127.0.0.1 -U appointment_user -d appointment_booking_test && exit 0; sleep 1; done; exit 1");
        docker("run", "--rm", "--network", "container:" + id,
            "-e", "DATABASE_URL=postgresql://appointment_user:" + password + "@127.0.0.1:5432/appointment_booking_test?schema=public",
            "-e", "JWT_SECRET=" + randomBytes(32).toString("hex"), id, "sh", "-ec",
            "npm run db:deploy && npm run test:access && npm run test:employee && node --test tests/unit/appointment.state.test.cjs && npm run test:ameer");
    } finally {
        docker("stop", id);
    }
} finally {
    docker("image", "rm", id);
}
