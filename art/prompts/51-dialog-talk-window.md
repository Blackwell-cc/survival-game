# หน้าต่างคุยกับ NPC และปุ่มในเมือง ให้เข้ากับธีมเกม (สำหรับ Codex · งาน N41)

> เจ้าของสั่ง 2026-12-05: "อยากให้ Codex ช่วยออกแบบเฟรมที่เราคุยกัน ให้ดูเป็นธีมของเกมเรา อันนี้ดูธรรมดาไปหน่อย รวมถึงสีปุ่มต่างๆ" และ "ตอนสนทนาอยากให้มีบทสรุป แล้วกดจบ ไม่ใช่กดอ่านได้เรื่อยๆ มันดูวนลูป" · ตอนนี้กล่องคุยในหมู่บ้านวาดด้วย CSS ล้วน ดูเหมือนเว็บทั่วไป · งานนี้วาดชิ้นส่วนเป็นภาพ แล้วโค้ดเอาไปใส่แทน CSS
>
> **เป็นส่วนเสริมของชุด UI ใหม่ N37** (`art/prompts/47-ui-hud-kit.md`, แบบหน้าจอ `docs/07-ui.md`): N37 ทำ HUD หน้าต่าง หัวป้าย แท็บ สวิตช์ · N41 ทำเฉพาะสิ่งที่หน้าต่างคุยต้องใช้และ N37 ไม่มี (ป้ายชื่อคนพูด กรอบรูปหน้า หัวข้อให้เลือก กล่องสรุปตอนจบ ลูกศรอ่านต่อ) และ **ชุดปุ่มของเมือง** ที่สวยกว่าปุ่ม X9 เดิม · ใช้วัสดุ สี และระดับความละเอียดเดียวกับ N37 ทุกชิ้น ถ้าไฟล์ N37 อยู่บน GitHub แล้ว ให้วางเทียบกันตอนวาด

## What the game has now (look before drawing)
- The hub dialog is CSS only (`src/ui/hub.css`, `.hub-dialog`, `.hub-btn`): a 4 px brown border, 18 px round corners, a cream gradient, a red button with a gold rim and a cream button. The NPC portrait sits in a plain rounded square on the left. The talk itself is one line of text with "Another tip" and "Goodbye", and "Another tip" cycles forever.
- The talk is being rewritten in code at the same time: the player reads a greeting, picks from 2–4 **topics** (each read once, then marked done), and the talk ends with a short **summary note** and an **End talk** button. Your pieces are the look of exactly those parts.
- The X9 buttons (`ui_button_primary.png` red face, `ui_button_secondary.png` cream face) are flat and plain; the owner wants nicer button colours. N41's town buttons replace them in the village (X9 stays for in-run screens; don't edit X9 files).
- Text is HTML on top of your images, in Thai and English, so the pieces carry **no text** and every place where text sits is a flat, calm colour.

## Theme
Same family as N37 (read its "Style" section): indigo-plum `#241d38` and cream parchment `#fbf3e2` surfaces, brass-gold trim `#ffd166` / `#b8862a` / `#7a5418`, warm wood `#6b4426`, two-step bevels, a 1 px dark inner line, rivets or tiny gems only at the corners. For the talk window lean warm and cosy: parchment inside, wood-and-brass frame, our own 8-ray sun emblem as the small recurring mark (never a real religious symbol). Accents: ruby red for the main action, green `#5ad16a` for "done". Cute but cool, all ages. It should feel like a page of an adventurer's journal in a wooden frame, not a web form.

## Technical rules (all pieces)
- Exact pixel grid, blown up by a whole number (sizes in the table). `npm run art -- --out=<scratch> art/incoming/<file>` must print `exact xN pixel grid`. Alpha 0 or 255 only. At most 16 colours per file (as N37). Crisp square pixels, 1 px dark outline, light from the top-left, no blur, no glow, no noisy dithering. Draw with a script in `art/source/51-dialog-talk-window.mjs` (like `art/source/09-ui-kit.mjs`) so a redo is easy.
- **Stretch rules (9-slice):** the game stretches every frame to any size. Corners (size in the "corner" column) keep their size and hold all ornaments. Between the corners each edge looks the same all along its length (plain or evenly repeating, nothing in the middle of an edge). The centre is **one flat colour** (or exactly transparent where the table says so). A darker parchment rim inside the frame goes inside the edge band, not in the centre.
- No letters, numbers or symbols that read as words.

## Pieces (save to `art/incoming/`)
| # | File | Grid → upscale | Corner | What it is |
|---|---|---|---|---|
| 1 | `ui_dialog_frame.png` | 48×48 → ×16 (768×768) | 12 | **The talk window.** A wood frame with a brass two-step bevel and a 1 px dark inner line, brass corner caps; the top-left cap carries a tiny 8-ray sun. Flat parchment centre `#fbf3e2`; a 2 px slightly darker parchment rim inside the edge band. Make this first; it is the style reference for the rest. |
| 2 | `ui_dialog_nameplate.png` | 64×16 → ×12 (768×192) | 16 left/right, 4 top/bottom | The speaker's name plate that overlaps the top-left of the frame. Built like N37's `ui_window_header` plaque but smaller and ruby red with a brass rim and short folded tails. The middle stretches sideways only; the face behind the text is flat. |
| 3 | `ui_dialog_portrait_frame.png` | 32×32 → ×24 (768×768) | 8 | The frame around the NPC portrait: wood and brass like item 1, a little thicker, a small rivet in each corner. **Transparent centre** (the game puts a warm backdrop and the 64×64 portrait inside). |
| 4 | `ui_button_town_primary.png` | 48×16 → ×16 (768×256) | 6 | **Town main button** (open shop, accept, End talk). Ruby-red face with a lighter top band, brass two-step bevel, 2 px darker lip at the bottom so it looks raised. Flat face behind the text. Richer than X9's `ui_button_primary.png`, same outer size and slice. |
| 5 | `ui_button_town_primary_hover.png` | same | 6 | Item 4 a step brighter, the brass catching more light. Same outer size and shape. |
| 6 | `ui_button_town_primary_pressed.png` | same | 6 | Item 4 pressed: face down 1 px, lip gone, bevel flipped, colours a step darker. |
| 7 | `ui_button_town_secondary.png` | same | 6 | **Town quiet button** (back, Goodbye, Ask again). Cream or light-wood face, wood rim with a thin brass line, 2 px wood lip. Clearly a button next to item 4 without competing with it. |
| 8 | `ui_button_town_secondary_hover.png` | same | 6 | Item 7 a step brighter. |
| 9 | `ui_button_town_secondary_pressed.png` | same | 6 | Item 7 pressed (as item 6 does for item 4). |
| 10 | `ui_button_town_disabled.png` | same | 6 | Greyed brown-beige button for "coming soon" and "can't afford": flat, no lip, clearly not clickable but not ugly. |
| 11 | `ui_dialog_choice.png` | 64×16 → ×12 (768×192) | 14 left, 6 right, 5 top/bottom | **A topic row** the player taps ("About this village", "Where should I go?"). A slim parchment strip a shade darker than the window, a thin wood underline, and on the fixed left cap a small brass sun bullet. Flat centre. |
| 12 | `ui_dialog_choice_hover.png` | same | same | Item 11 highlighted: warm gold-cream face, the sun bullet brighter. |
| 13 | `ui_dialog_choice_read.png` | same | same | Item 11 after the topic was read: faded face, the bullet replaced by a small green tick, so the player sees what is done and the talk doesn't feel like a loop. |
| 14 | `ui_dialog_note.png` | 32×32 → ×24 (768×768) | 8 | **The closing summary box** at the end of a talk ("What I learned: …"). A small pinned note: lighter cream paper, a thin green or brass border, a tiny brass pin with the sun on the top-left corner. Flat centre. |
| 15 | `ui_dialog_next.png` | 16×16 → ×24 (384×384) | — | A small "more text" arrow (pointing down) in brass-gold with a dark outline, at the bottom-right of the text while there is more to read. One frame; the game bounces it. |

Keep X9 and N37 files untouched; these are new files. If the X9 buttons look out of place next to these, say so in the `.md` (don't redo them here).


## Colour sheet
`docs/art-previews/n41-dialog-ui-colors.json` with the final colours the code needs, so the HTML text matches your art:
```json
{
  "text": "#3b2414", "textSoft": "#7a5a3e", "name": "#fff6e6", "nameShadow": "#6e1418",
  "primaryText": "#fff6e6", "primaryTextShadow": "#6e1418",
  "secondaryText": "#3b2414", "disabledText": "#8a7a68",
  "choiceText": "#3b2414", "choiceReadText": "#8a7a68", "noteText": "#2b4a40",
  "highlight": "#a8262b", "backdropDim": "rgba(30, 18, 8, 0.45)",
  "slices": { "ui_dialog_frame.png": [12, 12, 12, 12], "ui_dialog_nameplate.png": [4, 16, 4, 16], "ui_button_town_primary.png": [6, 6, 6, 6] }
}
```
(values above are a starting point; write the ones you actually used, and list `slices` as `[top, right, bottom, left]` in grid pixels for every 9-slice piece.)

## Mock-up (the most important part for the owner)
`docs/art-previews/n41-dialog-ui.png`, 1920×1080 (two 960×540 game screens side by side, each blown up from your pieces at a whole number scale; no smoothing):
1. **Left, talking:** the talk window over a dimmed village (a flat dimmed grass `#4a8c3a` is fine), the elder's portrait in item 3 (`portrait_npc_elder.png`, use the N40 one if it already exists), the name plate "Village Elder" on item 2, two lines of natural speech, the bouncing arrow, three topic rows (one in the hover look, one already read with the tick), and at the bottom a secondary "Goodbye" button.
2. **Right, the ending:** the same window with the closing note (item 14) holding a short summary ("Learned: the meadow is to the east; slimes are weak to fire"), and the buttons "End talk" (primary) and "Ask again" (secondary). One more button shown disabled ("Coming soon").
Write the mock-up text in English, using a clean pixel-friendly font; text in the mock-up is only for the preview.
Also a stretch test `docs/art-previews/n41-dialog-ui-stretch.png`: items 1, 3, 11 and 14 each stretched to three sizes (small, wide, tall) and every button at three widths, on cream `#f6e7c1`, so we can see nothing smears.

Plus `docs/art-previews/n41-dialog-ui.md` (what each piece is, colours used, anything you bent) and `docs/art-previews/n41-dialog-ui.json` with one entry per file: `{ "file": "ui_dialog_frame.png", "grid": [48, 48], "scale": 16, "colors": n, "slice": [12, 12, 12, 12] }` (bare filename, no folder; `slice` omitted for item 15).

## Steps for Codex
1. Work in `D:\UPCLASS-CODEX` on `codex/night-art`: `git fetch origin`, merge `origin/auto/v0.2.0`.
2. Read `AGENTS.md`, `docs/01-art-bible.md`, `docs/07-ui.md`, `art/prompts/09-ui-kit.md`, `art/prompts/47-ui-hud-kit.md` (N37, same family), this file, and look at `src/ui/hub.css` (`.hub-dialog`, `.hub-btn`).
3. Draw item 1 first, then the rest to match. Check each file with `npm run art -- --out=<scratch>`. Make the mock-up, the stretch test, the colour sheet, `.md` and `.json`.
4. Don't edit `art/asset-selection.json`, `src/`, `tools/`, `public/assets/` or `docs/tasks.md`.
5. Add "start" and "done" lines with the code N41 in `coord/codex-status.md`, commit and push `codex/night-art`.
6. If you can't make the images, say so; don't use UI packs, assets from other games, or anything traced from `art/references/`.

## After the files arrive (Claude and the code chat do this)
Claude merges, runs `npm run art`, registers group N41. The town UI code (the same chat that assembles N37) then swaps the CSS borders and buttons for these pieces (`border-image` with the slices above, `image-rendering: pixelated`), applies the colour sheet, and checks every village window on desktop and phone.
