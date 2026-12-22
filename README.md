# ReadRichards — Public Download Site

This repository (`sanplawir/ReadRichards-site`) hosts **only** the public GitHub Pages download site, the live update manifest (`docs/version.json`), and signed, R8-minified release APKs published under GitHub Releases.

The ReadRichards application source code is maintained separately in a private repository and is not mirrored here.

## Live Endpoints

- **Download Site:** https://sanplawir.github.io/ReadRichards-site/
- **Version Manifest:** https://sanplawir.github.io/ReadRichards-site/version.json
- **Latest APK Release:** https://github.com/sanplawir/ReadRichards-site/releases/download/v1.0.2/ReadRichards-v1.0.2.apk

## Latest Verified Release (`v1.0.2`)

- **Size:** `7,810,860` bytes (`7.45 MB`)
- **Min Android:** 8.0+ (API 26)
- **Released:** `2026-12-23T07:51:00+08:00`
- **SHA-256:** `66ec965934cf38bf99ae9e3e24359ef1174cb7d2c9c0cdedf33e56344b9e7412`

## Verifying a Download

Every release published in `docs/version.json` includes its exact byte size (`apkSizeBytes`) and `sha256` checksum. Before installing, compare the downloaded APK hash against the manifest:

- **Windows (PowerShell):** `Get-FileHash .\ReadRichards-v1.0.2.apk -Algorithm SHA256`
- **macOS / Linux:** `sha256sum ReadRichards-v1.0.2.apk`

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
