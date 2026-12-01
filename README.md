# Guitar Tuner

**Live website:** [Guitar Tuning Tools](https://guitartuningtools.com/) — free microphone and reference-tone tuner for guitar, bass, ukulele and mandolin. See the [tuning library](https://guitartuningtools.com/tuning/) and [chromatic tuner](https://guitartuningtools.com/chromatic-tuner/).
Dependency-free static web app. Frozen V4.0 45-route scope, local Web Audio processing, no backend or paid API.

## Build
Node 22: npm ci; npm run check; npm run preview.
Cloudflare Pages: main / npm run build / dist / Node 22. Default is a noindex ad-free preview.

## Release
SITE_URL (HTTPS origin), RELEASE_READY=1 and SEO_VERIFIED=1 required for production indexing. All 45 existing product routes are eligible for indexing in the release profile, with 49 sitemap entries including four policy pages. This does not guarantee actual search indexing. No placeholder domain.
ENABLE_ADS=1 requires AD_CLIENT, AD_SLOT, a separate AUDIO_ORIGIN and AD_ISOLATION_VERIFIED=1, AD_CMP_VERIFIED=1. The ad build denies microphone access on the main origin; live audio opens in a separate top-level ad-free site. AUDIO_ONLY=1 builds that origin, always noindex. Provider approval and browser security verification remain required.

## Current release and remaining gates
See [current production release status](docs/current-release-status.md) for the verified baseline and [remaining gates](docs/remaining-release-gates-20261201.md) for external acceptance. Historical research exports, including the original US positions, are outside dist. No further product-route expansion planned.

## Maintenance
QA-only tools live under `qa/`; the public build stays dependency-free. Full QA dependency audit is separate from the runtime audit. See `docs/remaining-release-gates-20261201.md` for external gate evidence.
IndexNow public ownership key is deployed only on the released canonical host. A one-time tagged merge submits the 49 canonical URLs after the live commit is verified; no monthly resubmission of unchanged URLs. IndexNow acceptance is not Google sitemap submission or a guarantee of indexing.
GitHub Actions monthly and PR/push tests. No Codex or Workers scheduler. No automatic unreviewed production dependency changes.

Monthly production checks use the confirmed canonical origin in the workflow; no additional repository variable is required. Scheduled failures open or update a single maintenance issue.

## Final engineering checks
The release matrix tests preview, index-enabled, advertising and isolated audio builds with synthetic domains and identifiers, rejects unsafe configurations, validates local links, IDs, sitemap and the 582 keyword mappings, then restores a noindex preview. Local preview applies generated `_headers` and redirects so browser regression exercises the same declared policies. Browser tests cover offline tuning and reference audio. These checks do not establish approval from an ad network, real-device accuracy, search performance, or an actual Cloudflare deployment.

## Launch configuration
Optional CONTACT_EMAIL is rendered on About and Privacy. Use a verified owned HTTPS origin as SITE_URL, RELEASE_READY=1, SEO_VERIFIED=1 only after owner confirmation. The workflow already uses the confirmed canonical origin. Keep ENABLE_ADS unset until provider approval and actual isolated-origin verification. Push/manual production probe verifies Cloudflare against main independently of local tests. See docs/launch-checklist.md.
