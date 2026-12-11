import { spawn } from "node:child_process";

// Production entrypoint: apply pending migrations first, then start the
// standalone Next.js server. The migrator uses the same advisory lock as
// scripts/migrate.mjs, so overlapping container starts do not race.
const migration = spawn(process.execPath, ["scripts/migrate.mjs"], {
  env: process.env,
  stdio: "inherit",
});

const migrationStatus = await new Promise((resolve, reject) => {
  migration.once("error", reject);
  migration.once("exit", (code, signal) => {
    if (signal) resolve(1);
    else resolve(code ?? 1);
  });
}).catch((error) => {
  console.error("Production migration could not start:", error.message);
  return 1;
});

if (migrationStatus !== 0) {
  console.error(
    "Production migration failed. The app will not start until migrations succeed.",
  );
  process.exit(migrationStatus);
}

const server = spawn(process.execPath, ["server.js"], {
  env: process.env,
  stdio: "inherit",
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    if (!server.killed) server.kill(signal);
  });
}

server.once("error", (error) => {
  console.error("Production server could not start:", error.message);
  process.exit(1);
});
server.once("exit", (code) => process.exit(code ?? 0));
