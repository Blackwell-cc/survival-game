# Game-making skills for Claude Code (installed 2026-12-07)

The owner asked for game-making skills from free sources, installed into this project. Claude Code loads each folder here as a skill: the folder holds a `SKILL.md` that says when to use it.

**Project rules come first.** `AGENTS.md`, `CLAUDE.md`, `docs/` and the owner's decisions override anything a skill says. Examples:
- art follows `docs/01-art-bible.md`;
- `src/sim/` stays free of Phaser;
- no paid services.

Generic advice in these skills (Godot or Unity code, Steam, other engines) is background only.

Every file was read before install. They contain only `name` and `description` frontmatter: no `allowed-tools`, hooks or shell commands that run on load. Their few helper scripts are optional:
- the Python scripts need Pillow, and Python is not installed on this machine;
- `game-detail-bar/scripts/phone_perf.mjs` needs Playwright.

None of them runs unless someone calls it.

## Phaser 4 (official, MIT)

**Source**
- Copied from `node_modules/phaser/skills/`, the exact Phaser we use (4.2.1).
- Folder and `name` are prefixed `phaser-` so they don't clash with generic skills; the text is unchanged.
- Upstream: https://github.com/phaserjs/phaser/tree/master/skills (newer copies there are checked against 4.3).

**Installed (16)**
- Getting around v4: `phaser-v4-new-features`, `phaser-v3-to-v4-migration` (most web examples are Phaser 3; this lists what changed).
- Drawing and effects: `phaser-sprites-and-images`, `phaser-animations`, `phaser-particles`, `phaser-filters-and-postfx` (Glow and the like), `phaser-render-textures`, `phaser-graphics-and-shapes`, `phaser-game-object-components` (blend modes, tint, depth).
- Motion, camera and world: `phaser-tweens`, `phaser-cameras`, `phaser-tilemaps`.
- Setup and text: `phaser-scale-and-responsive`, `phaser-scenes`, `phaser-text-and-bitmaptext`, `phaser-loading-assets`.

To add more, copy another folder from `node_modules/phaser/skills/` the same way. Left out: physics, input, audio and other basics this game already has.

## Game design and production

| Skill | Use it for | Source (commit) | Licence |
|---|---|---|---|
| `game-feel` | Juice: screen shake, hit-stop, squash/stretch, knockback | gamedev-skills/awesome-gamedev-agent-skills `skills/disciplines/game-feel` (523eb36) | Apache-2.0 |
| `create-game-assets` | Art direction brief, consistent sprite sets, AI-art handoff, asset QA | same repo, `skills/disciplines/create-game-assets` (523eb36) | Apache-2.0 |
| `game-ui-ux` | HUD and menu layout, flow, readability | same repo, `skills/disciplines/game-ui-ux` (523eb36) | Apache-2.0 |
| `level-design` | Map pacing, flow, landmarks (stages, hub village) | same repo, `skills/disciplines/level-design` (523eb36) | Apache-2.0 |
| `performance-optimization` | Frame budgets, profiling, phone performance | same repo, `skills/disciplines/performance-optimization` (523eb36) | Apache-2.0 |
| `rpg` | Stats, modifier stacks, XP curves, damage, items, rarity | same repo, `skills/genres/rpg` (523eb36) | Apache-2.0 |
| `roguelike` | Run structure, meta-progression, runs that feel fair | same repo, `skills/genres/roguelike` (523eb36) | Apache-2.0 |
| `game-docs` | Game design documents and feature specs | same repo, `skills/workflows/game-docs` (523eb36) | Apache-2.0 |
| `vfx-realtime` | Skill effects that read clearly: shape, timing, colour, value contrast, anticipation | omer-metin/skills-for-antigravity `skills/vfx-realtime` (e8dcf4e) | Apache-2.0 |
| `combat-design` | Designing abilities, combat feel and roles | same repo, `skills/combat-design` (e8dcf4e) | Apache-2.0 |
| `pixel-art-sprites` | Character sprite design, palettes, animation readability | same repo, `skills/pixel-art-sprites` (e8dcf4e) | Apache-2.0 |
| `game-detail-bar` | Finish-quality checklist for web games: feedback, animation, art direction, HUD, phone | Xyloforge/claude-game-skills `skills/game-detail-bar` (31aa45e) | MIT |

Each folder keeps its upstream `LICENSE.txt` or `LICENSE.md`. The Apache-2.0 skills are unchanged copies. `game-detail-bar` mentions a sister skill, `game-asset-pipeline`, which was not installed: our art pipeline is Codex plus `tools/`.

### Looked at, not installed
- **Donchitos/Claude-Code-Game-Studios.** Its skills need that project's own hooks, folder layout and 49 agents, and run shell scripts on load. Installing it means taking over the project structure.
- **gamedev-skills `phaser-core`.** It targets Phaser 3; we use the official Phaser 4 skills instead.
- **Godot, Unity, Unreal and Roblox skills.** Wrong engine.
