# Kitakarítunk demo

VarBro portfolio demo. A CONCEPT, not a real client. Static HTML/CSS/JS, GitHub Pages from `main` (root), no build step.

- Repo: `vargagyorgy1204-create/kitakaritunk`
- Live: https://vargagyorgy1204-create.github.io/kitakaritunk/

## Testing: FAST rules (default)

- After a change: one screenshot at 1440x900 and one at 390x844, plus a console check.
- Lighthouse and extra viewports only when the prompt says "FULL CHECK".
- Keep reports short.
- Screenshots go in `audit/` (gitignored).

## Icons

- Lucide is pinned (`lucide@1.73.0`, `dist/umd/lucide.min.js`, with an SRI hash in `index.html`). Do not switch it back to `@latest`; this overrides the global rule. To upgrade, change the version and the hash together.

## Demo honesty

- Demo sites show no e-mail address — phone placeholder + form only.
- Demo addresses are a district only, no street (e.g. "Budapest, XIII. kerület").
- The quote form is a demo: it must never send or store anything.
