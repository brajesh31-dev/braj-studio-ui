# Security policy

Braj Studio is a static creative-technology preview. Current controls are local sample interactions, not real transactions, authentication, recording, hardware or remote agent services. Nonetheless browser script, assets, package files, routing and workflows require careful maintenance.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting if the repository exposes that feature; otherwise contact the maintainer through an established private channel. Do not post credentials, personal data, exploitable payloads or private source in public issues. Include affected repository path, exact commit, browser/environment, concise observed behavior, minimal non-sensitive reproduction and likely impact. If private reporting is unavailable, open a public issue containing only a request for a private reporting channel, not details.

There is no promised response time, security certification or automatic bounty. A report is not resolved until the actual affected behavior is corrected and verification recorded.

## Scope and safe testing

Use a disposable local checkout and fictional sample data. Do not test third-party systems or send requests to external services. Review DOM rendering, literal text, origin/frame boundaries, script and asset paths, permissions, package entrylists, browser motion/keyboard accessibility and workflow secrets. Existing standalone demos use local security policy and silence mechanisms; do not weaken them to enable media. Do not load unknown lifecycle scripts. Offline package dry-run is not an online vulnerability audit. No passwords, tokens, keys, customer data or protected recordings may be embedded in examples.

Current public source is partial; affected preview-only records may not have standalone files. Report the exact route and available evidence, without fabricating source. Keep upstream notices and rights intact. See [testing](docs/testing.md) and [provenance](docs/provenance.md).
