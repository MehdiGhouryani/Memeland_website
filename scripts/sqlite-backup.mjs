import "dotenv/config";

import { resolve } from "node:path";
import {
  createEncryptedBackup,
  decodeBackupKey,
  resolveSqliteDatabasePath,
} from "./lib/sqlite-backup.mjs";

function parseArguments(argv) {
  const options = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const option = argv[index];
    if (option === "--help") return { help: true };
    if (!["--output"].includes(option)) {
      throw new Error(`Unknown option: ${option}`);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for ${option}`);
    }
    options.set(option, value);
    index += 1;
  }
  return { output: options.get("--output") };
}

try {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    console.log("Usage: npm run db:backup -- --output <off-instance-encrypted-file>");
    process.exit(0);
  }
  if (!args.output) {
    throw new Error("Specify an encrypted backup destination with --output.");
  }

  const key = decodeBackupKey(process.env.MEMELAND_BACKUP_KEY);
  const databasePath = resolveSqliteDatabasePath(
    process.env.DATABASE_URL ?? "file:./prisma/memeland.db",
  );
  const result = await createEncryptedBackup({
    databasePath,
    outputPath: resolve(args.output),
    key,
  });

  console.log(
    `Encrypted SQLite backup created: ${result.outputPath} (${result.bytes} bytes; integrity ${result.integrity}; ${result.tableCount} tables).`,
  );
} catch (error) {
  console.error(`SQLite backup failed: ${error instanceof Error ? error.message : "unexpected error"}`);
  process.exitCode = 1;
}
