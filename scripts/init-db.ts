import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getPool, hasDatabaseUrl } from "../src/lib/db/client";

async function main() {
  if (!hasDatabaseUrl()) {
    throw new Error("DATABASE_URL is required.");
  }

  const schema = await readFile(resolve(process.cwd(), "src/lib/db/schema.sql"), "utf8");
  const pool = getPool();
  await pool.query(schema);
  console.log("Database schema applied.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
