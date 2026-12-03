import { spawn } from "node:child_process";

const [command, ...args] = process.argv.slice(2);
const allowedCommands = new Set(["create-admin", "check", "info"]);

if (!command || !allowedCommands.has(command)) {
  console.error("Usage: npm run auth:cli -- <create-admin|check|info> [Better Auth CLI options]");
  process.exit(2);
}

const executable = process.platform === "win32" ? "npx.cmd" : "npx";
const nodeOptions = [
  process.env.NODE_OPTIONS,
  "--conditions=react-server",
].filter(Boolean).join(" ");

const child = spawn(
  executable,
  ["--yes", "auth@1.7.29", command, ...args, "--config", "src/lib/auth.ts"],
  {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, NODE_OPTIONS: nodeOptions },
  },
);

child.on("error", (error) => {
  console.error(`Unable to start the Better Auth CLI: ${error.message}`);
  process.exitCode = 1;
});
child.on("exit", (code, signal) => {
  if (signal) {
    console.error(`Better Auth CLI stopped by signal ${signal}.`);
    process.exitCode = 1;
  } else {
    process.exitCode = code ?? 1;
  }
});
