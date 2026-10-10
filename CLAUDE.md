# Painful Form

## Release notes
Every change that players can notice must be added to `changelog.html` in the same commit as the change.
- Add entries under the current unreleased version, or start a new version section above the previous one (newest first). Use patch versions (1.0.2, 1.0.3, ...) for fixes and small features, and minor versions (1.1.0) for new forms or big features.
- Only list what players can see or feel. Leave out developer-only changes (local dev conveniences, test switches like `?snoop`, refactors).
- Group entries under "New" and "Fixed". Describe them for players, in plain words, in the Office's voice.
- When starting a new version, bump `Release notes (vX.Y.Z)` in the footer of every page (`grep -l "Release notes (v" *.html`).

## Saved progress
Players' progress lives in localStorage under `oar-records` (see `records.js`). Updates must never rename that key, change the shape of what's stored in a way that breaks old records, or clear it. Only the player's own actions (Form 99-W withdrawal) remove records.
