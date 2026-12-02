# QuickMonero desktop builds

The supported local release workflow targets Windows x64 with Node.js 24 or newer.

## Prepare and build

1. Install the locked dependencies with `npm ci`.
2. Run the checks documented in the root README with disposable test profiles.
3. Run `npm run build-win` to produce setup and portable executables in `dist/`.

The Windows build command uses `--publish never`. Creating local artifacts does
not publish a GitHub release. Local executables are unsigned unless a signing
certificate is explicitly configured.

## Branding and verification

- `assets/img/quickmonero-qm.png` is the QM mark used in the application header.
- `build/quickmonero-qm.ico` provides the Windows application and installer icons.
- `local_modules/MainWindow/Styles/quickmonero.css` defines the orange accents.
- Keep versions in package.json, the root lockfile entries and README consistent.
- Verify the packaged application with an empty temporary profile, including
  the welcome screen, wizard navigation and image loading.
- Calculate SHA-256 hashes using `Get-FileHash -Algorithm SHA256` for both EXEs.

Keep LICENSE.txt, dependency notices and vendor/monero/LICENSE with the release.
Never include wallet profiles, recovery keys, server credentials or QA data.

The repository also contains macOS/Linux build configuration. Those artifacts
require separate platform validation before release.
