# Security hardening of the existing preview

This note records the first default CodeQL scan of the public source at commit `96e24e8d3b99ac926f289ae22fe38e16420668cd`. The scan identified eighteen high-severity insecure-randomness findings and one medium-severity identity replacement.

| Finding | Existing file(s) | Remediation |
| --- | --- | --- |
| `js/insecure-randomness` | `kits/thread/strap-clasp/component.js`, `kits/thread/sealed-notice/component.js`, `kits/thread/pull-tabs/component.js` | Replace the bundled UUID generator's four `Math.random()` draws with a 128-bit browser Web Crypto draw, preserving the same RFC 4122 version and variant mask and output format. |
| `js/identity-replacement` | `tools/build-pages.cjs` | Remove an exact no-op text replacement that changed the word Copy to itself. The visible code-copy button remains unchanged. |

The three controls contain attributed upstream visual runtime and accompanying MIT license notices. This repair does not relicence or claim ownership of any upstream material. The modified files retain their notices and are excluded from new original-only package releases. No external recordings or audio are added.

## Scope

The randomness change only affects object identifier generation inside the bundled graphics runtime. It is not a redesign, new control, dependency change, audio behavior modification or replacement of the underlying visual implementation. Other uses of pseudorandom numbers for visual motion remain unchanged. Web Crypto is built into modern browser runtimes, including the HTTPS Pages deployment and normal localhost development.

The identity replacement removal only removes an operation that could never change the generated page. The rest of the site's partial-build availability behavior is preserved.

## Validation

- Review the exact minimal source diff against the baseline and verify the three modified scripts with Node syntax checking.
- Generate a thousand UUIDs per patched generator as a regression sample, checking uniqueness, the version-4 marker, the correct variant, length and hexadecimal shape. This sample verifies format and implementation wiring, not a mathematical proof of randomness.
- Feed a deterministic zero buffer into the UUID formatter to check the preserved version and variant masks.
- Build the partial static gallery and verify the existing complete packages offline; do not inflate 116 preview-only records into installed source packages.
- Confirm the next default CodeQL analysis resolves those findings automatically. Merely seeing a green workflow is not proof that a security alert is closed.

Report a newly discovered issue through the project's security process rather than placing sensitive details into a public issue.
