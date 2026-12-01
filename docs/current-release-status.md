# Current production release status — 2026-12-01

Canonical site: https://guitartuningtools.com/
Cloudflare Pages: main, Node 22, npm run build, dist. Confirmed contact: contact@guitartuningtools.com (delivery intentionally not checked).
Scope: 45 product routes, 49 indexable URLs including four policy pages; 582 keyword mappings. Ordinary preview builds remain noindex; do not assert the production-bound pages.dev hostname is noindex or redirected. Owner deferred www/pages.dev redirects and mailbox receipt.

## Verified release baseline
- Commit b7dcd4a11289ed273ed6948f0a8cc5a888922bf9, main and production matched. https://github.com/garrison2025/Guitar-Tuner/actions/runs/46594807476
- 45 routes, 539 simulated crawler requests, CFCFAF both paths 301 with variant fragment, 45 production security profiles passed.
- 16 unit tests; Chromium, Firefox and WebKit browser regression; cache rollback simulation and local two-origin isolation passed.
- Lighthouse 13.6.0 and Playwright 1.58.2, isolated locked QA tree; zero npm audit findings at this run. Three representative local lab pages scored 100/100/100/100. Not actual-user CWV.
- GitHub monthly cron; failure issue drill #21 created and closed. No extra service.
- Google and Bing ownership notices verified. IndexNow 49 submitted HTTP 202 on run 46592776377; key validation not confirmed. No repeated submission of unchanged URLs.
- Original US competitor export matched 41/41 terms, 36 with numeric organic positions. Public competitor task pages are evidence of intent, not controlled live US ranking.
- Zanderjaz email submission sent, not accepted/publication confirmed. GitHub README links are first-party, not an earned backlink.

## Remaining external gates
- Ads disabled in production; no verified approved ad account or live CMP. Retain fail-closed flags and separate ad-free audio origin requirement. Provider configuration, consent acceptance/denial/withdrawal and live isolation require actual external approval and testing.
- Physical microphones and OS/device compatibility remain unverified. Real-recording classification QA, completed on 24 clips, is separate from physical-device capture and calibrated cents measurement.
- Fresh US localized SERP, Search Console/Bing sitemap dashboard state, independent backlink publication, Cloudflare production rollback and GitHub main protection are external. Main was unprotected at latest check. See [remaining gates](remaining-release-gates-20261201.md) for exact settings and procedures.
- Do not mark external gates passed without evidence. No additional product routes, paid APIs or recurring external audio downloads. Historical design/audit documents are snapshots, superseded for current status by this file.

Recorded-note exercise baseline: run 46595931773, 20/24 clips met the predetermined 80% confident-frame criterion (12/12 electric, 8/12 acoustic). Three acoustic clips had no confident frames; one E2 had mixed frames. This is a failed real-recording acceptance gate, not a passed device test. Onset-aligned recheck in run 46596127169 also returned 20/24. B3/B4/G4 returned no detector frames; E2 returned E1 in three of seven confident frames. The actual recording pitch/label and hardware capture have not been independently calibrated. These baseline results are retained as historical evidence. Full-duration baseline run 46596905506 passed 21/24. Candidate harmonic-evidence fix at 6711f43 passed 24/24 in run 46597520622 (12 acoustic, 12 electric) under the unchanged >=3 confident frames and >=80% correct frames per clip gate. Acoustic B4 10/10, acoustic E2 20/20, electric D3 38/38 correct confident frames. This is recorded-audio regression, not calibrated physical-device acceptance. PR #24 carries the fix and test evidence.
