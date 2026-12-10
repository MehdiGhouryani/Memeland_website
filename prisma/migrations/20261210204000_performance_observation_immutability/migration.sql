-- Preserve the identity and source payload of each captured performance observation.
-- The nullable parent association may still be attached/detached independently.
CREATE TRIGGER "PerformanceObservation_evidence_no_update"
BEFORE UPDATE OF
  "id",
  "sourceSystem",
  "externalReference",
  "payload",
  "payloadSchemaVersion",
  "payloadSha256",
  "observedAt",
  "createdAt"
ON "PerformanceObservation"
BEGIN
  SELECT RAISE(ABORT, 'Performance observation evidence is immutable');
END;

CREATE TRIGGER "PerformanceObservation_no_delete"
BEFORE DELETE ON "PerformanceObservation"
BEGIN
  SELECT RAISE(ABORT, 'Performance observations are append-only');
END;
