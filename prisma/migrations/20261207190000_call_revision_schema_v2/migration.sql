-- Align the database guard with the V2 Call revision snapshots written by call-service.
-- Keep earlier immutable revisions intact; only future draft revisions use schema version 2.
DROP TRIGGER IF EXISTS "OpportunityCallRevision_insert";

CREATE TRIGGER "OpportunityCallRevision_insert"
BEFORE INSERT ON "OpportunityCallRevision"
WHEN NEW."revisionNumber"<=0
 OR NEW."schemaVersion"<>2
 OR json_valid(NEW."snapshot")=0
 OR COALESCE(json_extract(NEW."snapshot",'$.schemaVersion'),0)<>2
 OR NOT EXISTS (
   SELECT 1 FROM "OpportunityCall" c
   WHERE c."id"=NEW."callId" AND c."status"='DRAFT'
 )
BEGIN SELECT RAISE(ABORT,'Call revisions require a valid V2 snapshot and a draft call'); END;
