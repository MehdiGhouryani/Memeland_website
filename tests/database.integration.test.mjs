import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";

const baselineMigrationPath = new URL(
  "../prisma/migrations/20261203220000_sqlite_mvp/migration.sql",
  import.meta.url,
);
const authMigrationPath = new URL(
  "../prisma/migrations/20261204200000_admin_auth/migration.sql",
  import.meta.url,
);
const opportunityMigrationPath = new URL(
  "../prisma/migrations/20261205130000_opportunity_identity/migration.sql",
  import.meta.url,
);
const callsMigrationPath = new URL(
  "../prisma/migrations/20261205140000_opportunity_calls/migration.sql",
  import.meta.url,
);
const callPriceContextMigrationPath = new URL(
  "../prisma/migrations/20261205150000_call_price_context/migration.sql",
  import.meta.url,
);
const callRevisionV2MigrationPath = new URL(
  "../prisma/migrations/20261207190000_call_revision_schema_v2/migration.sql",
  import.meta.url,
);
const evmContractCaseMigrationPath = new URL(
  "../prisma/migrations/20261208110000_evm_contract_case_normalization/migration.sql",
  import.meta.url,
);

test("SQLite migration enforces localized content, lifecycle, enum and append-only invariants", async () => {
  const filename = join(tmpdir(), `memeland-${randomUUID()}.db`);
  const db = new Database(filename);

  try {
    db.pragma("foreign_keys = ON");
    db.pragma("journal_mode = WAL");
    db.pragma("busy_timeout = 5000");
    db.exec(await readFile(baselineMigrationPath, "utf8"));

    const legacyId = `legacy_${randomUUID().replaceAll("-", "")}`;
    const now = new Date().toISOString();
    const legacyExpiry = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'OWNER',1,?,?)`).run(
        legacyId, `${legacyId}@example.test`, "legacy-password-hash", "Legacy Owner", now, now
      );
    db.prepare(`INSERT INTO "AdminSession"
      ("id","adminUserId","tokenHash","expiresAt","createdAt")
      VALUES (?, ?, ?, ?, ?)`).run(
        `legacy_session_${legacyId}`, legacyId, "a".repeat(64), legacyExpiry, now
      );

    db.exec(await readFile(authMigrationPath, "utf8"));

    const legacyProjectId = `legacy_project_${legacyId}`;
    db.prepare(`INSERT INTO "Project"
      ("id","status","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING',?,?,?)`).run(legacyProjectId, legacyId, now, now);

    db.exec(await readFile(opportunityMigrationPath, "utf8"));

    const legacyEvmProjectId = `legacy_evm_project_${legacyId}`;
    db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','PREV','eip155:1','0xDeAdBeEF',?,?,?)`).run(
        legacyEvmProjectId, legacyId, now, now
      );

    db.exec(await readFile(callsMigrationPath, "utf8"));
    const legacyCallId = `legacy_call_${legacyId}`;
    db.prepare(`INSERT INTO "OpportunityCall"
      ("id","projectId","setupNumber","slug","deliveryType","horizon","visibility","title","thesis","entryMin","targetLevels","riskLevel","status","authorId","createdAt","updatedAt")
      VALUES (?, ?, 1, ?, 'COMMUNITY_CALL','SHORT_TERM','PUBLIC', ?, ?, ?, ?, 'HIGH','DRAFT', ?, ?, ?)`).run(
        legacyCallId,
        legacyProjectId,
        `legacy-call-${legacyId}`,
        "Legacy call awaiting price context",
        "This legacy Call existed before quote units and written invalidation requirements were introduced.",
        "0.01",
        JSON.stringify([{ label: "TP1", price: "0.02" }]),
        legacyId,
        now,
        now,
      );
    db.exec(await readFile(callPriceContextMigrationPath, "utf8"));
    db.exec(await readFile(callRevisionV2MigrationPath, "utf8"));
    db.exec(await readFile(evmContractCaseMigrationPath, "utf8"));

    assert.equal(
      db.prepare(`SELECT "contractAddress" FROM "Project" WHERE "id"=?`).get(legacyEvmProjectId).contractAddress,
      "0xdeadbeef",
      "existing EVM identities must be canonicalized without dropping project history",
    );

    const legacyCallContext = db.prepare(`SELECT "quoteSymbol","invalidationRule" FROM "OpportunityCall" WHERE "id"=?`).get(legacyCallId);
    assert.deepEqual(legacyCallContext, {
      quoteSymbol: "UNSPECIFIED",
      invalidationRule: "REVIEW REQUIRED: document the condition that invalidates this setup.",
    });

    const migratedLegacyProject = db.prepare(`SELECT
      "opportunityType","symbol","chainId","contractAddress","websiteUrl"
      FROM "Project" WHERE "id"=?`).get(legacyProjectId);
    assert.deepEqual(migratedLegacyProject, {
      opportunityType: "UNCLASSIFIED",
      symbol: null,
      chainId: null,
      contractAddress: null,
      websiteUrl: null,
    });


    const tables = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (?, ?, ?, ?, ?, ?, ?)",
    ).all("AdminUser", "ArticleTranslation", "PerformanceRecord", "AuditEvent", "AdminAccount", "AdminVerification", "rateLimit");
    assert.equal(tables.length, 7);
    const legacyUser = db.prepare(
      'SELECT "email", "passwordHash", "role" FROM "AdminUser" WHERE "id"=?'
    ).get(legacyId);
    assert.deepEqual(legacyUser, {
      email: `${legacyId}@example.test`,
      passwordHash: "legacy-password-hash",
      role: "OWNER",
    });
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM "AdminSession"').get().count, 0);
    const sessionColumns = db.prepare('PRAGMA table_info("AdminSession")').all().map((column) => column.name);
    assert.ok(sessionColumns.includes("token"));
    assert.ok(!sessionColumns.includes("tokenHash"));
    const userColumns = db.prepare('PRAGMA table_info("AdminUser")').all();
    assert.equal(userColumns.find((column) => column.name === "passwordHash")?.notnull, 0);
    assert.equal(db.pragma("foreign_keys", { simple: true }), 1);
    assert.equal(db.pragma("journal_mode", { simple: true }), "wal");

    const id = randomUUID().replaceAll("-", "");
    const tokenOpportunityId = `token_opportunity_${id}`;
    db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","dexUrl","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','MEME','eip155:1','0xabcd1234','https://dexscreener.com/ethereum/0xabcd1234',?,?,?)`).run(
        tokenOpportunityId, legacyId, now, now
      );
    const tokenOpportunity = db.prepare(`SELECT "opportunityType","symbol","chainId","contractAddress" FROM "Project" WHERE "id"=?`)
      .get(tokenOpportunityId);
    assert.deepEqual(tokenOpportunity, {
      opportunityType: "TOKEN",
      symbol: "MEME",
      chainId: "eip155:1",
      contractAddress: "0xabcd1234",
    });
    assert.throws(() => db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','OTHER','eip155:1','0xabcd1234',?,?,?)`).run(
        `duplicate_token_${id}`, legacyId, now, now
      ));
    assert.throws(() => db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','MIXED','eip155:1','0xAbCdEf12',?,?,?)`).run(
        `mixed_case_evm_token_${id}`, legacyId, now, now
      ));
    assert.throws(() => db.prepare(`UPDATE "Project" SET "contractAddress"='0xAbCd1234' WHERE "id"=?`)
      .run(tokenOpportunityId));

    const solanaAddress = "AbCd1234";
    const solanaProjectId = `solana_token_${id}`;
    db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','SOL1','solana:mainnet',?,?,?,?)`).run(
        solanaProjectId, solanaAddress, legacyId, now, now
      );
    db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','SOL2','solana:mainnet','abCd1234',?,?,?)`).run(
        `solana_token_case_distinct_${id}`, legacyId, now, now
      );
    assert.equal(
      db.prepare(`SELECT "contractAddress" FROM "Project" WHERE "id"=?`).get(solanaProjectId).contractAddress,
      solanaAddress,
      "case-sensitive Base58 addresses must remain unchanged",
    );
    assert.throws(() => db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','MISSING',NULL,NULL,?,?,?)`).run(
        `incomplete_token_${id}`, legacyId, now, now
      ));
    assert.throws(() => db.prepare(`INSERT INTO "Project"
      ("id","status","opportunityType","symbol","chainId","contractAddress","createdById","createdAt","updatedAt")
      VALUES (?,'RESEARCHING','TOKEN','lowercase','eip155:1','0xOther',?,?,?)`).run(
        `lowercase_token_${id}`, legacyId, now, now
      ));
    assert.throws(() => db.prepare(`UPDATE "Project" SET "chainId"='EIP155:1' WHERE "id"=?`)
      .run(tokenOpportunityId));
    const callId = `call_${id}`;
    db.prepare(`INSERT INTO "OpportunityCall"
      ("id","projectId","setupNumber","slug","deliveryType","horizon","visibility","title","thesis","entryMin","entryMax","quoteSymbol","targetLevels","invalidationPrice","invalidationRule","riskLevel","status","authorId","createdAt","updatedAt")
      VALUES (?,?,1,?,'COMMUNITY_CALL','SHORT_TERM','PUBLIC',?,?,?,?,?,?,?,?,'HIGH','DRAFT',?,?,?)`).run(
        callId,
        tokenOpportunityId,
        `meme-setup-${id}`,
        "MEME setup one",
        "A documented setup thesis with evidence, entry logic, target levels and invalidation context.",
        "0.01",
        "0.012",
        "USDC",
        JSON.stringify([{ label: "TP1", price: "0.02" }, { label: "TP2", price: "0.03" }]),
        "0.008",
        "A 15-minute close below the prior range low invalidates this setup.",
        legacyId,
        now,
        now,
      );
    assert.throws(() => db.prepare(`INSERT INTO "OpportunityCall"
      ("id","projectId","setupNumber","slug","deliveryType","horizon","visibility","title","thesis","entryMin","quoteSymbol","targetLevels","invalidationRule","riskLevel","status","authorId","createdAt","updatedAt")
      VALUES (?,?,1,?,'COMMUNITY_CALL','SHORT_TERM','PUBLIC','Duplicate setup','A documented setup thesis with enough detail to satisfy the record.','0.01','USDC','[]','A 15-minute close below the range low invalidates this setup.','HIGH','DRAFT',?,?,?)`).run(
        `duplicate_call_${id}`, tokenOpportunityId, `duplicate-setup-${id}`, legacyId, now, now
      ));
    const callRevisionId = `call_revision_${id}`;
    db.prepare(`INSERT INTO "OpportunityCallRevision"
      ("id","callId","editorId","revisionNumber","schemaVersion","snapshot","createdAt")
      VALUES (?,?,?,1,2,?,?)`).run(
        callRevisionId, callId, legacyId, JSON.stringify({ schemaVersion: 2, title: "MEME setup one", entryMin: "0.01" }), now
      );
    assert.throws(() => db.prepare(`INSERT INTO "OpportunityCallRevision"
      ("id","callId","editorId","revisionNumber","schemaVersion","snapshot","createdAt")
      VALUES (?,?,?,2,1,?,?)`).run(
        `call_revision_legacy_schema_${id}`, callId, legacyId,
        JSON.stringify({ schemaVersion: 1, title: "Legacy snapshot" }), now
      ));
    assert.throws(() => db.prepare(`INSERT INTO "OpportunityCallRevision"
      ("id","callId","editorId","revisionNumber","schemaVersion","snapshot","createdAt")
      VALUES (?,?,?,3,2,?,?)`).run(
        `call_revision_mismatched_payload_${id}`, callId, legacyId,
        JSON.stringify({ schemaVersion: 1, title: "Mismatched snapshot" }), now
      ));
    assert.throws(() => db.prepare(`UPDATE "OpportunityCallRevision" SET "snapshot"=? WHERE "id"=?`)
      .run(JSON.stringify({ mutated: true }), callRevisionId));
    assert.throws(() => db.prepare(`DELETE FROM "OpportunityCallRevision" WHERE "id"=?`).run(callRevisionId));
    const eventBody = JSON.stringify({ schemaVersion: 1, blocks: [{ type: "paragraph", content: [{ type: "text", text: "Entry context confirmed." }] }] });
    assert.throws(() => db.prepare(`INSERT INTO "OpportunityCallEvent"
      ("id","callId","eventType","body","authorId","occurredAt","createdAt")
      VALUES (?,?, 'COMMENTARY', ?,?,?,?)`).run(
        `premature_event_${id}`, callId, eventBody, legacyId, now, now
      ));
    const callReviewerId = `call_reviewer_${id}`;
    for (const [callAdminId, role, suffix] of [
      [callReviewerId, "OWNER", "reviewer"],
    ]) {
      db.prepare(`INSERT INTO "AdminUser"
        ("id","email","displayName","role","isActive","createdAt","updatedAt")
        VALUES (?,?,?, ?,1,?,?)`).run(
          callAdminId, `${suffix}+${id}@example.test`, `Call ${suffix}`, role, now, now
        );
    }
    db.prepare(`UPDATE "OpportunityCall" SET "status"='IN_REVIEW',"submittedAt"=? WHERE "id"=?`)
      .run(now, callId);
    db.prepare(`UPDATE "OpportunityCall" SET
      "status"='APPROVED',"reviewerId"=?,"approvedAt"=? WHERE "id"=?`).run(
        callReviewerId, now, callId
      );
    db.prepare(`UPDATE "OpportunityCall" SET
      "status"='PUBLISHED',"publisherId"=?,"publishedAt"=?,"issuedAt"=? WHERE "id"=?`).run(
        callReviewerId, now, now, callId
      );
    const callEventId = `call_event_${id}`;
    db.prepare(`INSERT INTO "OpportunityCallEvent"
      ("id","callId","eventType","body","authorId","occurredAt","createdAt")
      VALUES (?,?, 'COMMENTARY', ?,?,?,?)`).run(
        callEventId, callId, eventBody, legacyId, now, now
      );
    assert.throws(() => db.prepare(`UPDATE "OpportunityCallEvent" SET "body"=? WHERE "id"=?`)
      .run(JSON.stringify({ mutated: true }), callEventId));
    assert.throws(() => db.prepare(`DELETE FROM "OpportunityCallEvent" WHERE "id"=?`).run(callEventId));
    assert.throws(() => db.prepare(`UPDATE "OpportunityCall" SET "entryMin"='0.005' WHERE "id"=?`).run(callId));
    assert.throws(() => db.prepare(`UPDATE "OpportunityCall" SET "quoteSymbol"='UNSPECIFIED' WHERE "id"=?`).run(callId));
    assert.throws(() => db.prepare(`UPDATE "OpportunityCall" SET "invalidationRule"='REVIEW REQUIRED: not completed' WHERE "id"=?`).run(callId));

    const adminId = `admin_${id}`;
    const categoryId = `category_${id}`;
    const articleId = `article_${id}`;
    const translationId = `translation_${id}`;
    const revisionId = `revision_${id}`;
    db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'EDITOR',1,?,?)`).run(
        adminId, `ci+${id}@example.test`, "test-only-hash", "CI Admin", now, now
      );

    const passwordlessAdminId = `auth_admin_${id}`;
    db.prepare(`INSERT INTO "AdminUser"
      ("id","email","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,'ANALYST',1,?,?)`).run(
        passwordlessAdminId, `auth+${id}@example.test`, "Better Auth Admin", now, now
      );
    assert.equal(
      db.prepare('SELECT "passwordHash" FROM "AdminUser" WHERE "id"=?').get(passwordlessAdminId).passwordHash,
      null,
    );

    db.prepare(`INSERT INTO "AdminSession"
      ("id","adminUserId","token","expiresAt","createdAt")
      VALUES (?,?,?,?,?)`).run(
        `session_${id}`, adminId, "T".repeat(32),
        new Date(Date.now() + 60 * 60 * 1000).toISOString(), now
      );
    assert.throws(() => db.prepare(`INSERT INTO "AdminSession"
      ("id","adminUserId","token","expiresAt","createdAt")
      VALUES (?,?,?,?,?)`).run(
        `bad_session_${id}`, adminId, "short",
        new Date(Date.now() + 60 * 60 * 1000).toISOString(), now
      ));
    assert.throws(() => db.prepare(`UPDATE "AdminSession" SET "token"=? WHERE "id"=?`)
      .run("short", `session_${id}`));
    assert.throws(() => db.prepare(`INSERT INTO "AdminSession"
      ("id","adminUserId","token","expiresAt","createdAt")
      VALUES (?,?,?,?,?)`).run(
        `bad_dates_${id}`, adminId, "V".repeat(32), now, now
      ));
    assert.deepEqual(db.pragma("foreign_key_check"), []);

    assert.throws(() => db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'EDITOR',1,?,?)`).run(
        `bad_admin_${id}`, `CI+${id}@example.test`, "hash", "Bad Admin", now, now
      ));

    assert.throws(() => db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'SUPERUSER',1,?,?)`).run(
        `enum_admin_${id}`, `enum+${id}@example.test`, "hash", "Enum Admin", now, now
      ));

    db.prepare(`INSERT INTO "ArticleCategory" ("id","key","createdAt","updatedAt")
      VALUES (?,?,?,?)`).run(categoryId, `ci-category-${id}`, now, now);
    db.prepare(`INSERT INTO "ArticleCategoryTranslation"
      ("id","categoryId","locale","label","slug","createdAt","updatedAt")
      VALUES (?,?,'fa','تحلیل','تحلیل-بازار-فارسی',?,?)`).run(
        `category_fa_${id}`, categoryId, now, now
      );
    db.prepare(`INSERT INTO "Article" ("id","featured","createdAt","updatedAt")
      VALUES (?,0,?,?)`).run(articleId, now, now);
    db.prepare(`INSERT INTO "ArticleTranslation"
      ("id","articleId","categoryId","locale","slug","title","excerpt","body","status","authorId","createdAt","updatedAt")
      VALUES (?, ?, ?, 'fa', 'گزارش-بازار-فارسی', 'گزارش بازار', 'خلاصه فارسی',
              '{"type":"doc","content":[]}', 'DRAFT', ?, ?, ?)`).run(
        translationId, articleId, categoryId, adminId, now, now
      );

    for (const unsafe of ["", "-leading", "trailing-", "double--hyphen", "Uppercase", "two words", "bad/slug", "a?b", "a#b", "a%b"]) {
      assert.throws(() => db.prepare(
        `UPDATE "ArticleTranslation" SET "slug"=? WHERE "id"=?`
      ).run(unsafe, translationId), `Expected unsafe slug to be rejected: ${JSON.stringify(unsafe)}`);
    }

    assert.throws(() => db.prepare(
      `UPDATE "ArticleTranslation" SET "status"='PUBLISHED' WHERE "id"=?`
    ).run(translationId));

    db.prepare(`INSERT INTO "ArticleTranslationRevision"
      ("id","translationId","editorId","revisionNumber","schemaVersion","snapshot","createdAt")
      VALUES (?,?,?,1,1,'{"title":"Initial"}',?)`).run(
        revisionId, translationId, adminId, now
      );
    assert.throws(() => db.prepare(
      `UPDATE "ArticleTranslationRevision" SET "snapshot"='{"title":"mutated"}' WHERE "id"=?`
    ).run(revisionId));
    assert.throws(() => db.prepare(
      `DELETE FROM "ArticleTranslationRevision" WHERE "id"=?`
    ).run(revisionId));

    assert.throws(() => db.prepare(`INSERT INTO "ArticleTranslation"
      ("id","articleId","categoryId","locale","slug","title","excerpt","body","status","authorId","createdAt","updatedAt")
      VALUES (?, 'missing_article', ?, 'fa', 'orphan-article', 'x', 'x', '{}', 'DRAFT', ?, ?, ?)`
    ).run(`orphan_${id}`, categoryId, adminId, now, now));

    const performanceId = `performance_${id}`;
    db.prepare(`INSERT INTO "PerformanceRecord"
      ("id","instrument","direction","timeframe","entry","outcome","openedAt","methodologyVersion","status","createdById","createdAt","updatedAt")
      VALUES (?,'TEST-PAIR','LONG','1d',1,'OPEN',?,'ci-test-v1','DRAFT',?,?,?)`).run(
        performanceId, now, adminId, now, now
      );
    assert.throws(() => db.prepare(
      `UPDATE "PerformanceRecord" SET "status"='APPROVED' WHERE "id"=?`
    ).run(performanceId));

    const auditId = `audit_${id}`;
    db.prepare(`INSERT INTO "AuditEvent"
      ("id","actorType","action","schemaVersion","occurredAt") VALUES (?,'SYSTEM','ci.integration.test',1,?)`
    ).run(auditId, now);
    assert.throws(() => db.prepare(
      `UPDATE "AuditEvent" SET "action"='ci.mutated' WHERE "id"=?`
    ).run(auditId));
    assert.throws(() => db.prepare(
      `DELETE FROM "AuditEvent" WHERE "id"=?`
    ).run(auditId));
  } finally {
    db.close();
  }
});
