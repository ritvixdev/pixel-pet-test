# Unknown-page snapshot smoke (scaffold)

Placeholder for PLAN §8 P0 gate: saved HTML snapshots of real pages tested manually or in CI without live URLs in the repo.

## Intended workflow

1. Save a sanitized HTML snapshot (no credentials, strip scripts) under this folder.
2. Add a Playwright spec that loads `file://` snapshots and asserts:
   - Cat host mounts without console errors
   - Platform scan completes within budget
   - No click-blocking regressions

## Not included in M5

Live URLs and proprietary page captures stay out of git. Add snapshots locally when validating new sites.
