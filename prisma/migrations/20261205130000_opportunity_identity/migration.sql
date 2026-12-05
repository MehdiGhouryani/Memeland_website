-- Preserve all existing Project rows; they remain UNCLASSIFIED until an editor supplies reviewed identity data.
ALTER TABLE "Project" ADD COLUMN "opportunityType" TEXT NOT NULL DEFAULT 'UNCLASSIFIED';
ALTER TABLE "Project" ADD COLUMN "symbol" TEXT;
ALTER TABLE "Project" ADD COLUMN "chainId" TEXT;
ALTER TABLE "Project" ADD COLUMN "contractAddress" TEXT;
ALTER TABLE "Project" ADD COLUMN "dexUrl" TEXT;
ALTER TABLE "Project" ADD COLUMN "websiteUrl" TEXT;
ALTER TABLE "Project" ADD COLUMN "twitterUrl" TEXT;
ALTER TABLE "Project" ADD COLUMN "telegramUrl" TEXT;

CREATE UNIQUE INDEX "Project_chainId_contractAddress_key"
ON "Project"("chainId", "contractAddress");

CREATE INDEX "Project_opportunityType_status_idx"
ON "Project"("opportunityType", "status");

-- The database enforces core token identity invariants independently of application validation.
CREATE TRIGGER "Project_opportunity_identity_insert"
BEFORE INSERT ON "Project"
WHEN NEW."opportunityType" NOT IN ('UNCLASSIFIED','TOKEN','PROTOCOL','PRODUCT','NARRATIVE')
 OR (NEW."opportunityType"='TOKEN' AND (
      trim(coalesce(NEW."symbol",''))=''
      OR trim(coalesce(NEW."chainId",''))=''
      OR trim(coalesce(NEW."contractAddress",''))=''
 ))
 OR (NEW."symbol" IS NOT NULL AND (
      NEW."symbol"!=upper(trim(NEW."symbol"))
      OR length(NEW."symbol")>24
      OR NEW."symbol" GLOB '*[^A-Z0-9._-]*'
 ))
 OR (NEW."chainId" IS NOT NULL AND (
      NEW."chainId"!=lower(trim(NEW."chainId"))
      OR length(NEW."chainId")>64
      OR NEW."chainId" GLOB '*[^a-z0-9:_-]*'
 ))
 OR (NEW."contractAddress" IS NOT NULL AND (
      trim(NEW."contractAddress")=''
      OR NEW."contractAddress"!=trim(NEW."contractAddress")
      OR length(NEW."contractAddress")>160
      OR NEW."contractAddress" GLOB '*[^A-Za-z0-9:_-]*'
 ))
 OR (NEW."dexUrl" IS NOT NULL AND length(NEW."dexUrl")>2048)
 OR (NEW."websiteUrl" IS NOT NULL AND length(NEW."websiteUrl")>2048)
 OR (NEW."twitterUrl" IS NOT NULL AND length(NEW."twitterUrl")>2048)
 OR (NEW."telegramUrl" IS NOT NULL AND length(NEW."telegramUrl")>2048)
BEGIN
  SELECT RAISE(ABORT,'Invalid Opportunity identity');
END;

CREATE TRIGGER "Project_opportunity_identity_update"
BEFORE UPDATE OF "opportunityType","symbol","chainId","contractAddress","dexUrl","websiteUrl","twitterUrl","telegramUrl"
ON "Project"
WHEN NEW."opportunityType" NOT IN ('UNCLASSIFIED','TOKEN','PROTOCOL','PRODUCT','NARRATIVE')
 OR (NEW."opportunityType"='TOKEN' AND (
      trim(coalesce(NEW."symbol",''))=''
      OR trim(coalesce(NEW."chainId",''))=''
      OR trim(coalesce(NEW."contractAddress",''))=''
 ))
 OR (NEW."symbol" IS NOT NULL AND (
      NEW."symbol"!=upper(trim(NEW."symbol"))
      OR length(NEW."symbol")>24
      OR NEW."symbol" GLOB '*[^A-Z0-9._-]*'
 ))
 OR (NEW."chainId" IS NOT NULL AND (
      NEW."chainId"!=lower(trim(NEW."chainId"))
      OR length(NEW."chainId")>64
      OR NEW."chainId" GLOB '*[^a-z0-9:_-]*'
 ))
 OR (NEW."contractAddress" IS NOT NULL AND (
      trim(NEW."contractAddress")=''
      OR NEW."contractAddress"!=trim(NEW."contractAddress")
      OR length(NEW."contractAddress")>160
      OR NEW."contractAddress" GLOB '*[^A-Za-z0-9:_-]*'
 ))
 OR (NEW."dexUrl" IS NOT NULL AND length(NEW."dexUrl")>2048)
 OR (NEW."websiteUrl" IS NOT NULL AND length(NEW."websiteUrl")>2048)
 OR (NEW."twitterUrl" IS NOT NULL AND length(NEW."twitterUrl")>2048)
 OR (NEW."telegramUrl" IS NOT NULL AND length(NEW."telegramUrl")>2048)
BEGIN
  SELECT RAISE(ABORT,'Invalid Opportunity identity');
END;
