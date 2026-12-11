import { resolve } from "node:path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { loadEnvironment, root } from "./lib.mjs";
import { databaseUrl, databaseError } from "./postgres.mjs";

// Arbitrary but stable application-wide key. Every migration run takes this
// PostgreSQL advisory lock on its single connection, so a rolling deployment
// or a manually triggered migrator cannot apply the same files concurrently.
const MIGRATION_LOCK_ID = 7_483_920_171;

await loadEnvironment();
let pool;
let locked = false;
try {
  pool = new Pool({
    connectionString: databaseUrl(
      process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL,
    ),
    max: 1,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () =>
    console.error("The PostgreSQL migration connection was interrupted."),
  );
  await pool.query("select pg_advisory_lock($1)", [MIGRATION_LOCK_ID]);
  locked = true;
  await migrate(drizzle(pool), { migrationsFolder: resolve(root, "drizzle") });
  console.log("PostgreSQL migrations applied.");
} catch (error) {
  console.error(databaseError(error));
  process.exitCode = 1;
} finally {
  if (pool && locked) {
    await pool
      .query("select pg_advisory_unlock($1)", [MIGRATION_LOCK_ID])
      .catch(() =>
        console.error(
          "The PostgreSQL migration lock was released by disconnect.",
        ),
      );
  }
  await pool?.end();
}
