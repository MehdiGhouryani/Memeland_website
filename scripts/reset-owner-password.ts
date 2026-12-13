import "dotenv/config";

import { hashPassword } from "better-auth/crypto";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

const targetEmail = "mehdi@gmail.com";

function readSecret(label: string): Promise<string> {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Run this command in an interactive SSH terminal.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    const finish = () => {
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
    };
    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          finish();
          reject(new Error("Password reset cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          resolve(value);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        if (character >= " ") value += character;
      }
    };

    process.stdout.write(label);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing. No database was changed.");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: databaseUrl }),
    log: ["error"],
  });

  try {
    await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL");
    await prisma.$queryRawUnsafe("PRAGMA foreign_keys = ON");
    await prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000");

    const owner = await prisma.adminUser.findUnique({
      where: { email: targetEmail },
      select: {
        id: true,
        role: true,
        isActive: true,
        banned: true,
        banExpires: true,
      },
    });

    if (!owner || owner.role !== "OWNER" || !owner.isActive) {
      throw new Error("The target account was not found as an active OWNER. No changes made.");
    }

    const activeBan =
      owner.banned && (owner.banExpires === null || owner.banExpires > new Date());
    if (activeBan) {
      throw new Error("The target OWNER account is currently banned. No changes made.");
    }

    const credentialAccounts = await prisma.adminAccount.findMany({
      where: { userId: owner.id, providerId: "credential" },
      select: { id: true },
    });

    if (credentialAccounts.length !== 1) {
      throw new Error(
        `Expected exactly one credential account for ${targetEmail}; found ${credentialAccounts.length}. No changes made.`,
      );
    }

    const firstPassword = await readSecret("New password (minimum 16 characters; input hidden): ");
    if (firstPassword.length < 16 || firstPassword.length > 128) {
      throw new Error("Password must be between 16 and 128 characters. No changes made.");
    }

    const confirmation = await readSecret("Confirm new password (input hidden): ");
    if (firstPassword !== confirmation) {
      throw new Error("Passwords did not match. No changes made.");
    }

    const passwordHash = await hashPassword(firstPassword);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const updated = await tx.adminAccount.updateMany({
        where: {
          id: credentialAccounts[0].id,
          userId: owner.id,
          providerId: "credential",
        },
        data: { password: passwordHash, updatedAt: now },
      });

      if (updated.count !== 1) {
        throw new Error("Credential account changed during reset. Transaction rolled back.");
      }

      await tx.adminSession.updateMany({
        where: { adminUserId: owner.id, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    console.log(`Password reset successfully for ${targetEmail}.`);
    console.log("All existing sessions for this OWNER were revoked.");
    console.log("The password was not printed or stored in command history.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    `Owner password reset failed: ${error instanceof Error ? error.message : "unexpected error"}`,
  );
  process.exitCode = 1;
});
