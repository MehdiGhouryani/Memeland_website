-- Preserve existing Call records without inventing their quote unit or invalidation logic.
-- Existing rows receive explicit review markers and remain excluded from public reads
-- until an owner/editor supplies verified values through a draft correction path.
ALTER TABLE "OpportunityCall"
ADD COLUMN "quoteSymbol" TEXT NOT NULL DEFAULT 'UNSPECIFIED';

ALTER TABLE "OpportunityCall"
ADD COLUMN "invalidationRule" TEXT NOT NULL DEFAULT 'REVIEW REQUIRED: document the condition that invalidates this setup.';

CREATE TRIGGER "OpportunityCall_price_context_insert"
BEFORE INSERT ON "OpportunityCall"
WHEN trim(NEW."quoteSymbol")=''
 OR NEW."quoteSymbol"='UNSPECIFIED'
 OR NEW."quoteSymbol"!=upper(trim(NEW."quoteSymbol"))
 OR length(NEW."quoteSymbol")>24
 OR NEW."quoteSymbol" GLOB '*[^A-Z0-9._-]*'
 OR length(trim(NEW."invalidationRule"))<20
 OR length(NEW."invalidationRule")>2000
 OR upper(NEW."invalidationRule") LIKE 'REVIEW REQUIRED:%'
BEGIN
  SELECT RAISE(ABORT,'Call price unit and invalidation rule must be documented');
END;

CREATE TRIGGER "OpportunityCall_price_context_update"
BEFORE UPDATE ON "OpportunityCall"
WHEN NEW."status"<>'ARCHIVED' AND (
     trim(NEW."quoteSymbol")=''
  OR NEW."quoteSymbol"='UNSPECIFIED'
  OR NEW."quoteSymbol"!=upper(trim(NEW."quoteSymbol"))
  OR length(NEW."quoteSymbol")>24
  OR NEW."quoteSymbol" GLOB '*[^A-Z0-9._-]*'
  OR length(trim(NEW."invalidationRule"))<20
  OR length(NEW."invalidationRule")>2000
  OR upper(NEW."invalidationRule") LIKE 'REVIEW REQUIRED:%'
)
BEGIN
  SELECT RAISE(ABORT,'Call price unit and invalidation rule must be documented');
END;

-- The quote unit and invalidation condition are part of the issued setup terms.
CREATE TRIGGER "OpportunityCall_price_context_issued_no_update"
BEFORE UPDATE OF "quoteSymbol","invalidationRule" ON "OpportunityCall"
WHEN OLD."status" IN ('PUBLISHED','ARCHIVED')
BEGIN
  SELECT RAISE(ABORT,'Issued Call price context is immutable; append an event instead');
END;
