-- Add update-specific evidence links without copying project-level references.
-- Existing updates remain unchanged and retain an empty source set until an editor adds evidence.

CREATE TABLE "ProjectUpdateTranslationSource" (
  "translationId" TEXT NOT NULL,
  "sourceReferenceId" TEXT NOT NULL,
  CONSTRAINT "ProjectUpdateTranslationSource_translationId_fkey"
    FOREIGN KEY ("translationId") REFERENCES "ProjectUpdateTranslation" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "ProjectUpdateTranslationSource_sourceReferenceId_fkey"
    FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  PRIMARY KEY ("translationId", "sourceReferenceId")
);

CREATE INDEX "ProjectUpdateTranslationSource_sourceReferenceId_idx"
ON "ProjectUpdateTranslationSource"("sourceReferenceId");
