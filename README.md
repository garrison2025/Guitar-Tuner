# Guitar Tuner
Dependency-free static web app. Frozen V4.0 45-route scope, local Web Audio processing, no backend or paid API.

## Build
Node 22: npm ci; npm run check; npm run preview.
Cloudflare Pages: main / npm run build / dist / Node 22. Default is a noindex ad-free preview.

## Release
SITE_URL (HTTPS origin), RELEASE_READY=1 and SEO_VERIFIED=1 required for production indexing. Three weak-evidence routes remain noindex. No placeholder domain.
ENABLE_ADS=1 requires AD_CLIENT, AD_SLOT, a separate AUDIO_ORIGIN and AD_ISOLATION_VERIFIED=1. The ad build denies microphone access on the main origin; live audio opens in a separate top-level ad-free site. AUDIO_ONLY=1 builds that origin, always noindex. Provider approval and browser security verification remain required.

## Outstanding release gates
Independent preset/source review; US SERP and index decision verification; real microphone accuracy, noise and latency tests on Windows/macOS/iOS/Android; E2E and accessibility/performance/offline; actual advertising isolation and approval; domain, contact, indexing, rollback and monthly workflow evidence. Synthetic tests are not real-device verification. Original user-supplied commercial research data is kept out of this public repository.

## Maintenance
GitHub Actions monthly and PR/push tests. No Codex or Workers scheduler. No automatic unreviewed production dependency changes.
