# ODP reference web app

**🇬🇧 English** · [🇷🇺 Русский](README.ru.md)

<p align="center"><img src="https://raw.githubusercontent.com/object-digital-passport/design-kit/a72e506b0c89c1cbc6474db59439c172b122c91d/brand/odp-mark-black.png" alt="ODP — original white mark on black" width="120"></p>

[Check a passport](https://object-digital-passport.github.io/verify-07.html) · [Register a profile](https://object-digital-passport.github.io/profile-07.html) · [Issue a passport](https://object-digital-passport.github.io/issue-07.html) · [ODP overview](https://github.com/object-digital-passport)

The example web interface for **[Object Digital Passport](https://github.com/object-digital-passport/specifications)**: register a profile, issue a passport for an object, and check one. Live at **https://object-digital-passport.github.io/**.

## How do I check a passport?

Open [`verify-07.html`](https://object-digital-passport.github.io/verify-07.html). No wallet is needed. Enter a passport ID or `odp://` locator to read its v0.7 registration and withdrawal status on Polygon. Supply an `.odpass` archive to check it locally: its files are compared with the archive's own manifest. If the registry cannot be read, the result stays unconfirmed. Only when the verifier explicitly confirms registration do the passport content and mint receipt match the registry. Even then, it does not show that the object is authentic or who the issuer is; that needs separate evidence.

Not implemented for v0.7 on this site: NFC payload checks, P-affiliation audit and document attestation. Coverage of SPEC §11 is incomplete, so read the registry result as observed checks, not as a conformance verdict.

## What are the limits of issuing?

v0.7 is deployed alpha and unaudited. Use a dedicated test wallet and non-sensitive data. A wallet registers one permanent profile, and each transaction costs network fees. Earlier generations are separate registries, and passports do not move between them; `verify-07.html` links to the earlier tools. The earlier `verify.html` includes a document-attestation tool that writes to the registry from your wallet.

## This is one implementation, not the standard

The protocol lives in its own repository, and it is the normative source:

- **[Specification](https://github.com/object-digital-passport/specifications/blob/main/SPEC.md)** — what a passport is and how verification works
- **[Contracts, schema, deployed addresses](https://github.com/object-digital-passport/specifications)**

Anything this site does that the specification does not require is a choice made here, and you are free to make a different one. Nothing about this site is privileged: any conforming implementation can verify its passports from the registry and the original files, without permission from this site. Long-term verification depends on access to both.

| Path | Role |
|------|------|
| [`frontend/`](frontend/) | HTML pages, CSS, UI scripts, interface strings under `localization/` |
| [`backend/`](backend/) | Browser-side registry client: ABI helpers, WalletConnect bundle, `registry-config.json`. There is no server — "backend" here means the code that talks to the chain from the page |
| [`docs/`](docs/) | How to use the site |
| [`frontend/e2e/`](frontend/e2e/) | Playwright smoke tests |

## Run it locally

```bash
TMP=$(mktemp -d) && cp -r frontend/. "$TMP/" && cp -r backend "$TMP/backend" && cd "$TMP" && python3 -m http.server 8080
# → http://127.0.0.1:8080/verify-07.html
```

Static files only, no build step — which is why the WalletConnect bundle is committed rather than built on deploy.

## Rebuilding the WalletConnect bundle

```bash
cd backend && npm install && npm run build:wc
```

`backend/js/odp-wallet-wc.bundle.js` is generated output. Code scanning ignores it, because findings inside it are in third-party code and the next build overwrites any edit.

## Which registry it talks to

The v0.7 pages use the Polygon deployment pinned in `backend/config/odp-0.7/` (chain ID 137) and check the approved runtime hashes before reading. `ODP_CONTRACT_ADDRESS` is injected at deploy time for the earlier-generation pages only. See the [deployment manifest](https://github.com/object-digital-passport/specifications/blob/main/chain/generations.json) for current addresses.

## History

[`CHANGELOG.md`](CHANGELOG.md). The site was `web/` inside the protocol repository until August 2026; its commits came across intact, so `git log` reaches back to the first release in March.

MIT.
