-- Relax the initial ASCII-only slug constraint without rewriting the applied baseline migration.
-- Slugs are locale-specific URL path segments. Application Zod validation will enforce the
-- canonical Unicode letter/number policy; PostgreSQL guarantees safe single-segment values.

ALTER TABLE "ArticleCategoryTranslation"
  DROP CONSTRAINT "ArticleCategoryTranslation_slug_check";
ALTER TABLE "ArticleCategoryTranslation"
  ADD CONSTRAINT "ArticleCategoryTranslation_slug_check"
  CHECK (
    "slug" <> ''
    AND "slug" = lower("slug")
    AND "slug" !~ '(^-|-$|--|[[:space:]/?#%])'
  );

ALTER TABLE "ArticleTranslation"
  DROP CONSTRAINT "ArticleTranslation_slug_check";
ALTER TABLE "ArticleTranslation"
  ADD CONSTRAINT "ArticleTranslation_slug_check"
  CHECK (
    "slug" <> ''
    AND "slug" = lower("slug")
    AND "slug" !~ '(^-|-$|--|[[:space:]/?#%])'
  );

ALTER TABLE "ProjectTranslation"
  DROP CONSTRAINT "ProjectTranslation_slug_check";
ALTER TABLE "ProjectTranslation"
  ADD CONSTRAINT "ProjectTranslation_slug_check"
  CHECK (
    "slug" <> ''
    AND "slug" = lower("slug")
    AND "slug" !~ '(^-|-$|--|[[:space:]/?#%])'
  );

COMMENT ON CONSTRAINT "ArticleCategoryTranslation_slug_check" ON "ArticleCategoryTranslation"
  IS 'Locale-safe Unicode slug path segment; application validation enforces canonical characters.';
COMMENT ON CONSTRAINT "ArticleTranslation_slug_check" ON "ArticleTranslation"
  IS 'Locale-safe Unicode slug path segment; application validation enforces canonical characters.';
COMMENT ON CONSTRAINT "ProjectTranslation_slug_check" ON "ProjectTranslation"
  IS 'Locale-safe Unicode slug path segment; application validation enforces canonical characters.';
