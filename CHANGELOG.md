# Changelog

**🇬🇧 English** · [🇷🇺 Русский](CHANGELOG.ru.md)

All notable changes to the ODP reference website are documented in this file.

The format is based on [Keep a Changelog 2.0.0](https://keepachangelog.com/en/2.0.0/) — the six
change types only, with the optional per-release summary that 2.0.0 introduced.

**This site is not versioned like the protocol.** Each `v0.x` of ODP is a separate on-chain
registry; this repository is one implementation that talks to whichever registry it is pointed
at. Entries here are dated, and note which protocol line the site targets. The protocol's own
history is in the [specification repository](https://github.com/object-digital-passport/specifications/blob/main/CHANGELOG.md).

## [Unreleased]

### Fixed

- **WalletConnect refusal no longer stalls.** When the relay refuses the site or Project ID (close code 3000), the dialog now closes and the page reports the failed connection instead of showing an empty QR code for about a minute.

### Removed

- **The ODP 0.6 site.** `verify.html`, `creator.html`, `passport.html`, the 0.6 registry client (`odp-contract.js`, `odp-passport-v03-ops.js`), the profile ID-card and date helpers, their translations, the legacy trust-disclosure page and `registry-config.json` are gone, as are the legacy links on the 0.7 verifier. The 0.7 pages cover verification, profile registration, issuing and passport actions. ODP 0.6 records can no longer be checked on this site; the 0.6 registry itself is unchanged on chain. `verify.html`, `creator.html` and `passport.html` remain as redirects to `verify-07.html`, `profile-07.html` and `issue-07.html`.

### Added

- **Passport history and JSON download on `verify-07.html`.** After a lookup the verifier lists registry and statement-journal events matched to the same finalized snapshot (and says when not all records loaded), and downloads the public registry facts as JSON. `did:odp` in that file is a naming convention; there is no DID resolver.
- **`passports-07.html`.** Passport list, share link and hosting-link editor for the pinned 0.7 deployment (SPEC section 13): list a profile's or wallet's passports (paged, finalized block), copy a link to the verifier, and let the issuer or its unexpired publishing agent change a passport's data and image links from a plain wallet. Only `https://`, `ipfs://` and `ar://` addresses are accepted, at most 512 bytes per field; hashes never change.
- **`affiliation-07.html`.** Display-only affiliation between brand, expert and museum profiles on the pinned `ODPRegistryRelations` (SPEC section 4): look up a profile's parent, history and children, check a pending request, and propose, withdraw, confirm, detach or leave from a plain wallet. Replaces the 0.6 affiliation tools; shows the immediate parent only and never implies endorsement.
- **`document-07.html`.** Wallet document anchor for the pinned 0.7 deployment (SPEC section 11): hash a file in the browser and record its SHA-256 from a registered externally owned wallet, or check which wallets recorded it. Replaces the 0.6 "document attestation" tools.

### Changed

- **Verifier QA fixes (0.7 page).** The legacy 0.6 verifier now says it searched only the ODP 0.6 registry (neutral card instead of a red "not registered") and links back to the 0.7 page with the ID; a profile that does not exist is its own not-found state, not a network error; language options are named by their visible text; text-field borders reach 3:1 contrast; an out-of-range unit index shows the page's message; the "Copied" status follows a language change; dates name their time zone; the file-check label has spacing. The WebKit QR test patched the camera on the wrong object (WebKit drops an instance-level override); it now patches `MediaDevices.prototype`.
- Split out of the protocol repository, with all 158 commits of site history preserved. Published at <https://object-digital-passport.github.io/> instead of two path segments deep, which makes the address independent of what any repository is called.
- `ODP_LIVE_BASE`, the single constant every generated verify link derives from, points at the new origin.
- The monorepo landing page is gone — the frontend has its own index, and the specification is published from its own repository now.

### Security

- `axios` pinned to ≥1.18.0 through `overrides`, resolving 28 advisories. The fix had landed in the protocol repository before this one was split off, and did not travel — the split was taken from a branch that predated it, so the alerts arrived here the day the repository was created. Nothing vulnerable ships either way: `axios` is absent from the built WalletConnect bundle.

### Added

- **0.7 verifier parity.** `verify-07.html` states the pinned generation, network and registry; separates legacy ODP 0.6 and hands off records the 0.7 registry does not have; accepts pasted links; shows the card, preview photo, anchors hash and unverified anchors of a registry-verified `.odpass`; compares a file with its originals by exact SHA-256; and lists NFC payload checks, P-affiliation audit and document attestation as unavailable in 0.7. Covered by new unit and Playwright tests against the normative vectors.
- **CI, for the first time.** The Playwright smoke test has been in this tree since v0.4.1 and no workflow had ever run it. A markdown link check and the read-layer unit tests run beside it.
- Known-answer vectors under `backend/test/vectors/`, copied from the specification, so this implementation can prove it agrees with the deployed contract without reading the contract's source.
- Redirect stubs at `/demo/*` so every address the monorepo served keeps resolving, query string intact — that is what carries `?id=ODP-…` on a scanned link.
- CodeQL configuration that excludes the generated WalletConnect bundle. Thirteen alerts against third-party build output were recurring against a file the next build overwrites.

## Earlier history

Before this repository existed, the site was `web/` inside the protocol repository. Its commits
came across intact, so `git log` reaches back to **22 March 2026** and the first release. What
changed in each protocol line — and what the site had to do to follow — is recorded in that
repository's [changelog](https://github.com/object-digital-passport/specifications/blob/main/CHANGELOG.md)
and [release notes](https://github.com/object-digital-passport/specifications/tree/main/docs/releases).

[Unreleased]: https://github.com/object-digital-passport/object-digital-passport.github.io/commits/main
