import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const rootEnv = Object.fromEntries(readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/).map(line => line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)).filter(Boolean).map(([, key, value]) => [key, value.replace(/^(['"])(.*)\1$/, "$2")]));
const env = { ...rootEnv, ...process.env };

const jobs = [
  { name: "api", args: ["run", "dev", "--workspace=@gmaps/api"] },
  { name: "web", args: ["run", "dev", "--workspace=@gmaps/web"], env: { API_URL: env.API_URL ?? "http://localhost:3001", WEB_PORT: env.WEB_PORT ?? "3000" } },
];

const children = jobs.map(({ name, args, env }) => {
  const child = spawn("npm", args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...rootEnv, ...env, FORCE_COLOR: "1" },
  });
  child.on("exit", (code) => {
    console.error(`[dev] ${name} exited with code ${code ?? "signal"}`);
    for (const c of children) if (c !== child && c.exitCode === null) c.kill();
    process.exit(typeof code === "number" ? code : 1);
  });
  return child;
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    for (const c of children) c.kill(sig);
  });
}
