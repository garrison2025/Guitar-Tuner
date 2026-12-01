# Launch checklist — current release

The canonical domain and all 45 product routes are live. See [current production release status](current-release-status.md) for evidence and [remaining release gates](remaining-release-gates-20261201.md) for external acceptance.

- [x] Confirm canonical domain and contact configuration; production HTTPS and main commit match.
- [x] Publish all 45 product pages and four policy pages; sitemap 49 URLs, canonical and robots validated.
- [x] 582 keyword mappings; public intent evidence and historical US export matched 41/41.
- [x] Locked QA dependency audit, unit/browser/accessibility/performance regression and local rollback.
- [x] Actual canonical CFCFAF redirect verification and current ad-free CSP/microphone policy.
- [x] Google/Bing property ownership; IndexNow submission received (HTTP 202, not completed indexing).
- [x] Monthly GitHub-only verification and issue notification drill.
- [ ] Approved ad provider, live certified CMP and separate audio origin.
- [ ] Physical instrument and device microphone matrix.
- [ ] Fresh controlled US ranks, dashboard sitemap acceptance, third-party backlink publication.
- [ ] Cloudflare actual rollback and repository branch protection.

Owner-deferred: mailbox receipt, www and pages.dev canonical redirects. Do not block releases solely on these checks. No additional product routes or paid dependencies.
