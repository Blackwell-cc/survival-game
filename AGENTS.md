# AGENTS.md — shared rules for every AI agent (Codex, Claude Code)

The owner communicates in Thai. Reply in Thai unless asked otherwise, and keep explanations simple: the owner codes a little and relies on AI for most code.

## Project
Web survivors-like game named **UP Class Online** ("UP Class" for short) with a job/class ladder in the spirit of classic online RPGs: create a character by picking one of 5 first classes (Warrior, Mage, Archer, Assassin, Cleric) -> two 2nd-class branches each -> ultimate classes in later updates. Pixel art, cute-but-cool, all ages. A hub village plus a world map of level-gated maps, each with a boss. Equipment (7 slots) drops from monsters and can be enhanced; a player market comes later. Cosmetic-only gacha. Solo first, online co-op later. Thai + English UI. Budget: free tiers only.

## Source of truth — read the relevant doc before working
- `docs/00-concept.md` — what the game is, pillars, scope, open decisions
- `docs/01-art-bible.md` — art rules: sizes, outline, palette, naming, pipeline
- `docs/02-classes.md` — classes, branches, level rules
- `docs/03-stages-monsters.md` — hub village, world map, maps, monsters, run structure
- `docs/04-gacha.md` — cosmetic gacha and monetization guardrails
- `docs/05-tech.md` — stack, architecture rules, commands
- `docs/06-items-economy.md` — equipment slots, drops, enhancement, player market
- `docs/tasks.md` — who does what; update the status when you start or finish a task

If a request conflicts with these docs, ask the owner before changing a decision. When a decision changes, update the doc in the same change.

## Roles
- **Claude Code:** game code, docs, art prompts, asset-pipeline scripts, integration.
- **Codex:** generate character and monster art from `art/prompts/`, review code, and take any task assigned to Codex in `docs/tasks.md`.
- **Owner:** makes decisions, hands work between agents, playtests.

## Hard rules
- Original IP only. No names, characters, art, music or monsters from Vampire Survivors, Ragnarok (e.g. Poring) or any other game. `art/references/` is style inspiration only: never trace, copy or ship it.
- All-ages content: modest default outfits, no gore, our own sun emblem instead of real religious symbols.
- Gacha is cosmetic only. Never add anything that boosts power or EXP.
- `src/sim/` is pure TypeScript with no Phaser import, so it can later run on a server. Rendering lives in `src/scenes/` and `src/render/`. Game content is data in `src/data/`.
- Every player-facing string goes through `t()` with keys in both `src/i18n/th.json` and `src/i18n/en.json`.
- Wrap every `localStorage` access in try/catch.
- Don't add paid services or dependencies that cost money.
- Don't commit or push unless the owner asks.

## Git and GitHub
- The shared repo is https://github.com/Blackwell-cc/survival-game (branch `main`). The owner works from more than one computer, and Codex works from GitHub, so GitHub is the meeting point.
- Start every session by getting the latest `main` (`git pull`). When the owner asks you to save work, commit and push it so the other machines and agents see it.
- Codex cloud tasks: work on your own branch and open a pull request to `main`; the owner reviews and merges. Opening that pull request is part of the task the owner gave you.
- Never force-push `main`, and never commit secrets (`.env`, API keys, tokens): treat everything in the repo as visible to others.
- `art/references/` exists only on the owner's main computer. If it's missing, use the text descriptions in `docs/01-art-bible.md` ("ภาพอ้างอิงแบบคำบรรยาย") instead.

## Art workflow
For every playable character, use the owner-approved Master Plan in `docs/01-art-bible.md` for head/body proportions and scale before following the class-specific prompt.
1. Prompts live in `art/prompts/`. Generate images to the spec written there.
2. Save raw outputs to `art/incoming/` using the naming rule in `docs/01-art-bible.md` (e.g. `hero_warrior_default_showcase.png`).
3. A script in `tools/` converts raw images into clean pixel art in `public/assets/`. Don't hand-edit files in `public/assets/`.
4. Update `docs/tasks.md` with the files you produced.

## Commands
- `npm install` — install dependencies
- `npm run dev` — dev server at http://localhost:5173
- `npm run typecheck` — TypeScript check
- `npm run art` — convert raw images in `art/incoming/` into pixel art in `public/assets/` (tools/pixelate.mjs)
- `npm run build` — typecheck + production build into `dist/`
