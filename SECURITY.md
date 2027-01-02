# Site security / Bezpieczeństwo witryny

- All published HTML includes a Content Security Policy. Most pages use script hashes or same-origin external scripts, no inline event handlers, and no plugin/object content. The Morocco guide retains a compatibility allowlist for Google Maps and changing inline content; it is not a strict XSS policy.
- After editing HTML, regenerate and verify script hashes in the same commit: `python3 security/csp.py --write PATH` and `python3 security/csp.py --check`. Never weaken the policy to make an error disappear.
- The guide's offline cache accepts limited HTTPS public image hosts, resources in /maroko/ and its news feed. Keep the client and worker allowlists synchronized.
- HLS is vendored and integrity-pinned; if upgrading it, verify its upstream provenance and recalculate SHA-384, update the cache version and test streams.
- Do not put private keys, passwords, tokens, recovery codes or user secrets in this public repository. The public Maps browser key must be restricted in Google Cloud to the website and necessary APIs, with quota/billing alerts.
- The FM261 author keys are private. Do not include them in screenshots, issue reports or logs. The API service must verify ownership and enforce its limits server-side.
- Report security issues privately to the repository owner. Do not publish sensitive details or test other people's accounts.
- Maintain off-site backups and monitor changes to main, Pages deployment, CSP, dependencies, API availability and secret-scanning/branch-protection settings.
- GitHub Pages controls HTTP response headers. Meta CSP cannot enforce frame-ancestors; use a suitable edge service if those headers are required.
