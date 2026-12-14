# Safe, one-time cleanup of audited GitHub refs.
[CmdletBinding()]
param([switch]$Apply)

$ErrorActionPreference = "Stop"
$Repo = "MehdiGhouryani/Memeland_website"
$Protected = @("main", "feat/light-theme-rebased")

$Candidates = [ordered]@{
  "architecture/modular-monolith-security-contract" = "d17ea4436fd4ee081e5f2e1f39bdde7ce1eed5d6"
  "feat/about-emblem-scene" = "40124694f09d20c619a5985ee240b307e8b9a9ea"
  "feat/admin-inbox-aging-activity" = "123ee5f99579fce6bd0d8586760888c94a878f62"
  "feat/admin-list-sorting-facets" = "0fd678cb36dec81bb9042ff8ead42667d37e3bb0"
  "feat/admin-operations-inbox" = "e1e3831041ee73446af9798abb3d0267403ef5ef"
  "feat/admin-opportunity-preview" = "b5b4bfd30c14400c5daa6a700a729223d8157bb6"
  "feat/admin-team-and-sessions" = "45bc7a071c902d9ee9419d9c81b2d134a7902ee6"
  "feat/article-category-localization" = "57ddcb1996af2a21f079b0d6145cf244037b3f57"
  "feat/light-theme-foundation" = "3b3b78dafb05abec9af3e72ee00c1084d11bc361"
  "feat/locale-translation-workflows" = "27009e7479a2eddfe769f6797e2f3f30b1ecd482"
  "feat/localized-canonical-hreflang" = "737e265cc61443d13e1b12a23dc811c999ae0f20"
  "feat/member-directory-management" = "fa579df71e2db675937f93304d74cd9632ddaccd"
  "feat/opportunity-revision-restore" = "9ec9290f0e0b125a0bdc712c85c129050a726842"
  "feat/public-listing-canonical-policy" = "cdbf2111ee91075b71d3fc09723b7678ba197b71"
  "feat/published-content-lastmod-sitemap" = "20783fff8bf8f9267a24a3bf23596b7cde1e0010"
  "feat/source-library-search-usage" = "d8f286a9969e41d3edcc6a222eeb5459c502cae4"
  "feat/source-metadata-audit" = "2f59cab60c76cadb115e7d8066a912e7c0a898c5"
  "feat/source-usage-cursor-pagination" = "a0dd395bd7283455223dc331852de3216d0cba5e"
  "feat/source-usage-pagination" = "9402ead8796b2f8289de29515726d7e4f02ac1e8"
  "feature/admin-auth-core" = "df086fcc2b74e8358b88bc165dce5c5b4a1eeec0"
  "feature/admin-rbac-policy" = "d87e07ba803ab4beb913505e0632d1fb948450d3"
  "feature/article-cms-ui-public-pages" = "4db05387da5a0d6a8f005885af9d73472d96c1f3"
  "feature/article-workflow-api" = "859c5208a5e59e9e76c4f36ac441c8375c716ddd"
  "feature/sqlite-backup-restore" = "fdb2a5cb9cce62af0eeb5ede62fc6f448d3bb7d0"
  "feature/versioned-rich-text" = "481fd611785042656032248779cbe28ab9b3f121"
  "fix/market-filter-light-theme" = "361c3f1d0f179ff645a091697e37d8fdf14c0ef6"
  "fix/robots-oai-protected-roots" = "1d25eea3b801b081e0dff81596f972effe8ba4f1"
  "phase1/config-boundary-audit" = "27e43ff81f66befc4538efc1bc3a6dfbd658a6a3"
  "phase1/domain-model-contract" = "823ef1f0f3994ee823c2a87abea17a18a9b3065a"
  "phase1/local-postgres-runbook" = "101a36161ee62c7b8d07747dd695ee7d64a375c3"
  "phase1/postgres-domain-foundation" = "436d45583cf940a844e04a42d537c2935dd1c2bc"
  "phase1/prisma7-foundation" = "7f1b6edc3b2a6a9e52c0c4418da8224e56dfbf35"
  "phase1/public-content-boundary" = "74a6e2ab446e31e67f780b0287d591a8c6473b38"
  "phase1/sqlite-mvp" = "64ad37e05f97ad4fdd0012994bd3cd73ee29ab76"
  "phase1/unicode-localized-slugs" = "cc3ba536cfa22303eaaef3a316868953212364a5"
  "qa/light-theme-cross-route" = "e34ff204821bc402850e0b405da84975a84654b3"
  "qa/reflow-text-spacing" = "58cc2da1bc635976b6d73d4d6c1f3457273ab589"
  "qa/wcag-audit" = "e33461ac3671da084bff13df950c1ba687b3b2c7"
  "seo/geo-aeo-foundation" = "ced8df473f4ae62b020efeb2148051ec3c9fe930"
  "ux/homepage-desktop-refresh" = "998fb86ee6e7416966306dc91318d2eda2591b40"
  "feat/admin-content-sort-controls" = "473aacbcfeae12817239ea04791bcbbf767373ec"
  "feature/project-editorial-workflow" = "516d8454cdaa9e96fd68cdb8a774c849ca1bad90"
  "tmp/hero-asset-transfer" = "c02dc24cc0d56d1d0cabfc5db02e46a3d1795fce"
  "dependabot/npm_and_yarn/dotenv-18.0.10" = "0cf494987643ab3d46ed811d82add43798a35599"
  "dependabot/npm_and_yarn/types/node-26.6.12" = "8e47d945aa833473e35cdf5bf4b90ebd6945997a"
}

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  throw "GitHub CLI (gh) is required."
}
gh auth status --hostname github.com *> $null
if ($LASTEXITCODE -ne 0) { throw "Run gh auth login first." }

$deleted = 0
$skipped = 0
foreach ($entry in $Candidates.GetEnumerator()) {
  $branch = $entry.Key
  $expectedSha = $entry.Value

  if ($Protected -contains $branch) {
    Write-Host "KEEP  $branch"
    $skipped++
    continue
  }

  $actualSha = gh api "repos/$Repo/git/ref/heads/$branch" --jq ".object.sha" 2>$null
  if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($actualSha)) {
    Write-Host "SKIP  $branch (missing)"
    $skipped++
    continue
  }
  if ($actualSha.Trim() -ne $expectedSha) {
    Write-Warning "SKIP  $branch (head changed; review before deletion)"
    $skipped++
    continue
  }

  $openPrJson = gh pr list --repo $Repo --state open --head $branch --json number
  if ($LASTEXITCODE -ne 0) { throw "Could not verify open PRs for $branch." }
  $openPrs = @($openPrJson | ConvertFrom-Json)
  if ($openPrs.Count -gt 0) {
    Write-Warning "SKIP  $branch (open PR exists)"
    $skipped++
    continue
  }

  if (-not $Apply) {
    Write-Host "READY $branch"
    continue
  }

  gh api --method DELETE "repos/$Repo/git/refs/heads/$branch" | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "FAIL  $branch"
    $skipped++
    continue
  }
  Write-Host "DELETED $branch"
  $deleted++
}

if ($Apply) {
  Write-Host "Complete. Deleted: $deleted; skipped: $skipped."
} else {
  Write-Host "Dry run only. Review the list, then run with -Apply to delete matching refs."
}
