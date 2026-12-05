# ODP — Reference Web App

*По-русски: [`README.ru.md`](README.ru.md).*

The example web interface for **[Object Digital Passport](https://github.com/object-digital-passport/specifications)**: register a profile, issue a passport for an object, and verify one. Live at **https://object-digital-passport.github.io/**.

**[Check an existing passport](https://object-digital-passport.github.io/verify-07.html)** — no wallet required. Check v0.7 registration and withdrawal status; supply an `.odpass` to check supplied files against the registry. Full SPEC §11 result reporting remains under review. Object authenticity and issuer identity require separate evidence.

**Issue on Polygon:** v0.7 is unaudited alpha. Use a dedicated test wallet and non-sensitive data. A wallet registers one permanent profile; transactions incur network fees.

[Register a profile](https://object-digital-passport.github.io/profile-07.html) · [Issue a passport](https://object-digital-passport.github.io/issue-07.html) · [Earlier generations](https://object-digital-passport.github.io/verify.html) · [ODP overview](https://github.com/object-digital-passport)

<p align="center"><img src="https://raw.githubusercontent.com/object-digital-passport/design-kit/a72e506b0c89c1cbc6474db59439c172b122c91d/brand/odp-mark-black.png" alt="ODP — original white mark on black" width="240"></p>

## This is one implementation, not the standard

The protocol lives in its own repository, and it is the normative source:

- **[Specification](https://github.com/object-digital-passport/specifications/blob/main/SPEC.md)** — what a passport is and how verification works
- **[Contracts, schema, deployed addresses](https://github.com/object-digital-passport/specifications)**

Anything this site does that the specification does not require is a choice made here, and you are free to make a different one. Nothing about this site is privileged: any conforming implementation can verify its passports using their original registry and files, without permission from the website. Long-term verification depends on access to both.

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

Open `/verify-07.html` for v0.7. Its reader uses the approved Polygon deployment (chain ID 137) and checks the core runtime hash. `ODP_CONTRACT_ADDRESS` configures the legacy pages. See the [deployment manifest](https://github.com/object-digital-passport/specifications/blob/main/chain/generations.json).

## History

[`CHANGELOG.md`](CHANGELOG.md). The site was `web/` inside the protocol repository until August 2026; its commits came across intact, so `git log` reaches back to the first release in March.

MIT.
