// supabase/tests/*.sql 을 로컬 DB에서 차례로 실행한다: npm run db:test
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const files = readdirSync("supabase/tests")
  .filter((f) => f.endsWith(".sql"))
  .sort();
let failed = false;
for (const f of files) {
  try {
    const out = execFileSync(
      "docker",
      [
        "exec",
        "-i",
        "supabase_db_famous-solo",
        "psql",
        "-U",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
        "-q",
        "-t",
        "-f",
        "-",
      ],
      {
        input: readFileSync(`supabase/tests/${f}`),
        encoding: "utf8",
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    console.log(
      `✔ ${f}: ${
        out
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l.includes("PASSED"))
          .join(" ") || "ok"
      }`,
    );
  } catch (e) {
    failed = true;
    console.error(`✖ ${f}\n${(e.stderr || e.message).toString().trim()}`);
  }
}
if (failed) process.exit(1);
