// 로컬 개발 환경 한 번에 세팅: npm run setup
// 1. .env.local 이 없으면 .env.example 로 만든다
// 2. Docker 확인 → 로컬 Supabase 를 (재)시작해 .env.local 의 카카오 키를 반영한다
// 3. 로컬 Supabase URL/키를 .env.local 에 채운다 (카카오 키 등 직접 넣은 값은 유지)
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

const ENV = ".env.local";
const run = (cmd, opts = {}) => execSync(cmd, { stdio: "pipe", encoding: "utf8", ...opts });
const step = (msg) => console.log(`\n▶ ${msg}`);
const fail = (msg) => {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
};

const readEnv = () =>
  Object.fromEntries(
    readFileSync(ENV, "utf8")
      .split(/\r?\n/)
      .filter((l) => /^[A-Z0-9_]+=/.test(l))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );

function writeEnv(values) {
  const lines = readFileSync(ENV, "utf8").split(/\r?\n/);
  const seen = new Set();
  const out = lines.map((l) => {
    const m = l.match(/^([A-Z0-9_]+)=/);
    if (!m || !(m[1] in values)) return l;
    seen.add(m[1]);
    return `${m[1]}=${values[m[1]]}`;
  });
  for (const [k, v] of Object.entries(values)) if (!seen.has(k)) out.push(`${k}=${v}`);
  writeFileSync(ENV, out.join("\n"));
}

step(".env.local 확인");
if (!existsSync(ENV)) {
  copyFileSync(".env.example", ENV);
  console.log("  .env.example 을 복사해 .env.local 을 만들었어요.");
}

step("Docker 확인");
try {
  run("docker info");
} catch {
  fail("Docker 가 실행 중이 아니에요. Docker Desktop 을 켜고 다시 npm run setup 하세요.");
}

step("로컬 Supabase (재)시작 — 처음엔 이미지를 받느라 몇 분 걸려요");
try {
  run("npx supabase stop");
} catch {
  /* 꺼져 있으면 무시 */
}
try {
  run("npx supabase start", { stdio: "inherit" });
} catch {
  fail("Supabase 시작 실패. 위 로그를 확인하세요.");
}

step("로컬 Supabase 값을 .env.local 에 채우기");
const status = Object.fromEntries(
  run("npx supabase status -o env")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    }),
);
if (!status.API_URL || !status.PUBLISHABLE_KEY || !status.SECRET_KEY) {
  fail("supabase status 에서 URL/키를 읽지 못했어요.");
}
writeEnv({
  NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: status.SECRET_KEY,
});

const env = readEnv();
if (!env.SUPABASE_AUTH_EXTERNAL_KAKAO_CLIENT_ID || !env.SUPABASE_AUTH_EXTERNAL_KAKAO_SECRET) {
  console.log(`
⚠ 카카오 키가 아직 없어요. 로그인만 빼고는 개발할 수 있어요.
  팀장에게 받은 두 값을 .env.local 에 넣고 npm run setup 을 한 번 더 실행하세요:
    SUPABASE_AUTH_EXTERNAL_KAKAO_CLIENT_ID=...
    SUPABASE_AUTH_EXTERNAL_KAKAO_SECRET=...`);
} else {
  console.log("\n✔ 카카오 키 확인됨");
}

console.log(`
✔ 세팅 완료. 이제 npm run dev → http://localhost:3000
  DB 관리 화면(Supabase Studio): http://localhost:54323`);
