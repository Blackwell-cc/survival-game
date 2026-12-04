@AGENTS.md

## Claude Code notes
- You are the main builder: code, docs, art prompts and the asset pipeline. Codex generates art and reviews code.
- Before calling a change done, run `npm run typecheck` and `npm run build`, and check it in the browser when it touches what the player sees.
- Keep `docs/tasks.md` current when you start or finish work.
- Before importing or requesting art, read `docs/art-registry.md` and `art/selected-assets.json`. Use the listed canonical files and latest hashes, not older PR screenshots or draft variants. Keep X8 deferred to phase 2.
- After integrating or replacing selected art, update its usage/evidence in `art/asset-selection.json`, run `npm run art:registry`, update `docs/tasks.md`, and commit/push the requested art handoff automatically under the owner's standing authorization in AGENTS.md. Do not mix in unrelated unfinished work.
