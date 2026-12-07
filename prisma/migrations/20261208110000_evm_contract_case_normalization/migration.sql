-- Canonicalize EVM contract addresses without changing case-sensitive Base58 identities.
-- The existing composite unique index rejects any historical rows that collide after normalization;
-- the migration deliberately fails closed rather than deleting or merging project records.
UPDATE "Project"
SET "contractAddress" = lower("contractAddress")
WHERE "chainId" GLOB 'eip155:*'
  AND "contractAddress" IS NOT NULL
  AND "contractAddress" <> lower("contractAddress");

CREATE TRIGGER "Project_evm_contract_insert"
BEFORE INSERT ON "Project"
WHEN NEW."chainId" GLOB 'eip155:*'
 AND NEW."contractAddress" IS NOT NULL
 AND NEW."contractAddress" <> lower(NEW."contractAddress")
BEGIN
  SELECT RAISE(ABORT,'EVM contract addresses must use lowercase canonical form');
END;

CREATE TRIGGER "Project_evm_contract_update"
BEFORE UPDATE OF "chainId","contractAddress" ON "Project"
WHEN NEW."chainId" GLOB 'eip155:*'
 AND NEW."contractAddress" IS NOT NULL
 AND NEW."contractAddress" <> lower(NEW."contractAddress")
BEGIN
  SELECT RAISE(ABORT,'EVM contract addresses must use lowercase canonical form');
END;
