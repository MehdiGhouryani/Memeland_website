import "dotenv/config";

import { resolve } from "node:path";
import {
  decodeBackupKey,
  restoreEncryptedBackup,
} from "./lib/sqlite-backup.mjs";

function parseArguments(argv) {
  const options = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const option = argv[index];
    if (option === "--help") return { help: true };
    if (!["--input", "--output"].includes(option)) {
      throw new Error(`Unknown option: ${option}`);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for ${option}`);
    }
    options.set(option, value);
    index += 1;
  }
  return { input: options.get("--input"), output: options.get("--output") };
}

try {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    console.log("Usage: npm run db:restore -- --input <encrypted-backup> --output <new-sqlite-file>");
    process.exit(0);
  }
  if (!args.input || !args.output) {
    throw new Error("Specify both --input and --output. Restore never overwrites an existing database.");
  }

  const key = decodeBackupKey(process.env.MEMELAND_BACKUP_KEY);
  const result = await restoreEncryptedBackup({
    inputPath: resolve(args.input),
    outputPath: resolve(args.output),
    key,
  });

  console.log(
    `SQLite backup restored to a new file: ${result.outputPath} (${result.bytes} bytes; integrity ${result.integrity}; ${result.tableCount} tables).`,
  );
  console.log("The live DATABASE_URL was not changed. Validate the restored file before switching the application.");
} catch (error) {
  console.error(`SQLite restore failed: ${error instanceof Error ? error.message : "unexpected error"}`);
  process.exitCode = 1;
}
