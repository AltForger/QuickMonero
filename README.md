<p align="center">
  <img src="assets/img/quickmonero-qm.png" width="180" alt="QuickMonero">
</p>
    
<h1 align="center">QuickMonero</h1>

<p align="center">
  <strong>A community-driven Monero wallet for Windows.</strong>
</p>

<p align="center">
  Fast · Non-custodial · Open source
</p>

## The story behind QuickMonero

QuickMonero is a community-driven continuation of the classic MyMonero desktop
wallet experience.

After active development of the original MyMonero desktop application came to
an end, a group of cryptocurrency enthusiasts decided that its simple and
approachable wallet experience deserved to live on.

We started from the original open-source foundation, modernized the application,
added a local Monero wallet engine, refreshed the interface and adapted it for
current Windows systems.

Our goal is straightforward: preserve the simplicity that made MyMonero popular
while continuing to improve the wallet as an open and independently maintained
community project.

QuickMonero is not an official MyMonero product and is not affiliated with the
original MyMonero team. Original copyright notices and open-source license terms
are preserved.

## Features

- Create new Monero wallets with 25-word recovery phrases.
- Restore standard 25-word and legacy 13-word Monero wallets.
- Optional restore height for faster synchronization.
- Encrypted local wallet storage protected by a password.
- Local transaction creation and signing.
- Full Monero wallet engine powered by `monero-ts` WebAssembly.
- Configurable remote Monero node.
- No complete blockchain download required.
- Receive addresses and QR codes.
- Transaction history and balance synchronization.
- Recipient, amount and network-fee confirmation.
- Send exact amounts or the complete unlocked balance.
- English and Russian interface.
- Portable and installed Windows editions.

## Downloads

Prebuilt Windows packages will be available on the
[GitHub Releases](https://github.com/AltForger/QuickMonero/releases) page.

Planned packages:

- `QuickMonero-0.2.7-x64-portable.exe`
- `QuickMonero-0.2.7-x64-setup.exe`
- `SHA256SUMS.txt`

The Windows executables are currently unsigned. Verify the SHA-256 checksums
published with each release.

## How synchronization works

QuickMonero connects to a configurable remote Monero node. It does not require
a separate `monero-wallet-rpc` process or a complete blockchain download.

Restoring an old wallet can still require scanning a large part of the Monero
blockchain. Setting a restore height from shortly before the wallet's first
transaction can significantly reduce the synchronization time.

A remote node can observe the connecting IP address and blockchain requests.
Use a node that you trust.

## Portable edition

The portable executable stores its application data in:

```text
%LOCALAPPDATA%\QuickMonero-Standalone
```

Moving only the executable does not move the wallet data.

If a legacy `QuickMonero-data` directory exists beside the executable, its
encrypted records are copied into an empty destination profile. Existing
destination profiles are not overwritten.

## Installed edition

The installed edition stores its application data in:

```text
%LOCALAPPDATA%\QuickMonero
```

Uninstalling QuickMonero does not remove wallet data. Portable and installed
editions use separate profiles. The data directory can also be overridden with
the `--user-data-dir` argument.

## Build from source

Requirements:

- Windows x64
- Node.js 24 or later
- npm

Install the locked dependencies:

```powershell
npm ci
```

Run QuickMonero from source:

```powershell
npm start
```

Build the Windows installer and portable executable:

```powershell
npm run build-win
```

Generated files are written to `dist/`. Building the project does not publish
anything automatically.

## Security

- Keep your recovery phrase offline.
- Never share a recovery phrase or private key.
- Back up your recovery phrase before receiving funds.
- Verify recipient addresses before confirming transactions.
- Download releases only from the official QuickMonero repository.
- Never use a funded wallet for development or testing.

## Project structure

```text
assets/          Application images and interface resources
build/           Windows application icons and build configuration
docs/            Documentation
local_modules/   Wallet interface and application modules
vendor/          Required third-party license notices
```

Generated dependencies, wallet profiles, build artifacts and local environment
files are excluded from the repository.

## License

QuickMonero is distributed under the BSD 3-Clause License.

The project includes code and dependencies originating from other open-source
projects. Their original copyright notices and license terms are retained in the
repository and distributed application.

QuickMonero is independently maintained by the AltForger community.
