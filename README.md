# ReadRichards — Public Download Site

This repository (`sanplawir/ReadRichards-site`) hosts **only** the public GitHub Pages download site, the live update manifest (`docs/version.json`), and signed, R8-minified release APKs published under GitHub Releases.

The ReadRichards application source code is maintained separately in a private repository and is not mirrored here.

## Live Endpoints

- **Download Site:** https://sanplawir.github.io/ReadRichards-site/
- **Version Manifest:** https://sanplawir.github.io/ReadRichards-site/version.json
- **Latest APK Release:** https://github.com/sanplawir/ReadRichards-site/releases/download/v1.0.1/ReadRichards-v1.0.1.apk

## Latest Verified Release (`v1.0.1`)

- **Size:** `7,794,476` bytes (`7.43 MB`)
- **Min Android:** 8.0+ (API 26)
- **Released:** `2026-12-23T07:06:00+08:00`
- **SHA-256:** `60745d4bd4d2ac73c6124c5916645a7d1c559a70a93ee3f54d1a77be8b610ff9`

## Verifying a Download

Every release published in `docs/version.json` includes its exact byte size (`apkSizeBytes`) and `sha256` checksum. Before installing, compare the downloaded APK hash against the manifest:

- **Windows (PowerShell):** `Get-FileHash .\ReadRichards-v1.0.1.apk -Algorithm SHA256`
- **macOS / Linux:** `sha256sum ReadRichards-v1.0.1.apk`

## Repository Layout

```
site-public/
├── PRODUCT.md      # Product truth and public surface facts
├── DESIGN.md       # Design system tokens and visual rules
├── README.md       # Public release repository guide
└── docs/           # GitHub Pages root (zero-build static site)
    ├── index.html
    ├── styles.css
    ├── app.js
    └── version.json
```

## Updating a Release

1. Upload the signed release APK to a matching GitHub Release tag (for example `v1.0.0`).
2. Update `docs/version.json` with the exact `versionCode`, `versionName`, `releasedAt`, `apkUrl`, `apkSizeBytes`, `sha256`, `minAndroidSdk`, `releaseNotes`, and `mandatory` values.
3. Commit and push to `main`; GitHub Pages serves `docs/` directly with zero build step.
