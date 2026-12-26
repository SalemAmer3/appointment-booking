const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const file = require("node:path").join(__dirname, "..", ".env");
const generate = () => randomBytes(32).toString("hex");
if (!fs.existsSync(file)) {
    fs.writeFileSync(file, "POSTGRES_PASSWORD=" + generate() + "\nJWT_SECRET=" + generate() + "\n", {flag:"wx", mode:0o600});
}
