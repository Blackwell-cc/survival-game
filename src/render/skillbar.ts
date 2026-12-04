import type Phaser from 'phaser';
import { POTION } from '../data/items';
import { MAX_SKILL_LEVEL, SKILLS } from '../data/skills';
import { t } from '../i18n';
import { SLOT_LEVELS } from '../sim/progression';
import type { OwnedSkill } from '../sim/types';
import type { World } from '../sim/world';
import { itemIconKey, skillIconKey } from './assets';
import { COLOR, textStyle } from './ui';
import { SLOT_BORDER, kitFrame, kitScale } from './uikit';

export interface SkillBarActions {
  cast(slot: number): void;
  toggleAuto(): void;
  autoCast(): boolean;
  /** Drink a potion (the potion slot, or Q). */
  drink(): void;
}

const SLOTS = SLOT_LEVELS.length;
/** Seconds of white flash when a skill becomes ready. */
const FLASH_TIME = 0.35;
const EDGE = { idle: 0x5a4a8a, ready: 0xffd166, locked: 0x3a3152, potion: 0x5ad16a };
/** The potion slot glows, asking to be pressed, when HP is below this share and a bottle is ready. */
const POTION_HINT_HP = 0.5;

/** The potion slot: icon, bottles left, cooldown. */
interface PotionSlot {
  x: number;
  y: number;
  size: number;
  /** Width of the gold frame's border in screen pixels. */
  border: number;
  frame: Phaser.GameObjects.NineSlice;
  icon: Phaser.GameObjects.Image;
  count: Phaser.GameObjects.Text;
  seconds: Phaser.GameObjects.Text;
  wasReady: boolean;
  flash: number;
}

interface Slot {
  /** Center and size on screen. */
  x: number;
  y: number;
  size: number;
  border: number;
  /** The kit's gold slot frame, and the brighter one shown once the skill reaches its max form. */
  frame: Phaser.GameObjects.NineSlice;
  maxFrame: Phaser.GameObjects.NineSlice;
  icon: Phaser.GameObjects.Image;
  seconds: Phaser.GameObjects.Text;
  key: Phaser.GameObjects.Text | null;
  lock: Phaser.GameObjects.Text | null;
  hit: Phaser.GameObjects.Rectangle | null;
  shownSkill: string;
  wasReady: boolean;
  flash: number;
}

/**
 * The skill bar at the bottom of the screen (docs/02-classes.md, "แถบสกิล"): the basic attack (small),
 * five skill slots that open with the in-run level, the potion slot (Q) and the auto/manual switch. Each slot shows the
 * skill icon, a dark sweep for the cooldown with the seconds left, a flash when ready, the key 1–5 and
 * five level dots. On a phone held upright the slots become bigger buttons in two rows at the bottom
 * right (two on top, three below), next to the thumb (the potion left of the top row), while the left
 * side stays free for the joystick.
 */
export class SkillBar {
  private back: Phaser.GameObjects.Graphics;
  private front: Phaser.GameObjects.Graphics;
  /** Above the slot frames: the "press me" glows and the max-form spark. */
  private glow: Phaser.GameObjects.Graphics;
  private basic: Slot | null = null;
  private slots: Slot[] = [];
  private potion: PotionSlot | null = null;
  private toggle: Phaser.GameObjects.NineSlice | null = null;
  private toggleText: Phaser.GameObjects.Text | null = null;
  private objects: Phaser.GameObjects.GameObject[] = [];
  private shownAuto: boolean | null = null;
  /** Top edge of the whole bar, so other HUD parts can stay above it. */
  top = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T,
    private readonly actions: SkillBarActions,
    private readonly depth: number,
  ) {
    this.back = add(scene.add.graphics()).setDepth(depth);
    // Between the icons (depth + 1) and the frames (depth + 2): cooldown sweeps, flashes, level dots.
    this.front = add(scene.add.graphics()).setDepth(depth + 1.5);
    this.glow = add(scene.add.graphics()).setDepth(depth + 3);
  }

  layout(width: number, height: number): void {
    for (const object of this.objects) object.destroy();
    this.objects = [];
    this.shownAuto = null;
    const unit = Math.min(width, height);
    const touch = this.scene.sys.game.device.input.touch;
    const cluster = touch && width < height;
    const pad = Math.max(8, Math.round(unit * 0.015));

    let size: number;
    const centers: [number, number][] = [];
    let basicAt: [number, number];
    let potionAt: [number, number];
    let potionSize: number;
    let toggleAt: [number, number];
    let toggleW: number;
    if (cluster) {
      // Phone upright: big buttons at the bottom right in three columns, two on top and three below.
      size = Math.round(Math.max(52, Math.min(80, unit * 0.16)));
      const gap = Math.round(size * 0.16);
      /** Column centre: 0 = left, 2 = right. */
      const col = (c: number) => width - pad - size / 2 - (2 - c) * (size + gap);
      const bottom = height - pad - size / 2;
      const upper = bottom - size - gap;
      centers.push([col(1), upper], [col(2), upper], [col(0), bottom], [col(1), bottom], [col(2), bottom]);
      basicAt = [col(-1) + size * 0.14, bottom + size * 0.14];
      // The potion takes the free spot at the left of the top row, above the basic attack.
      potionSize = Math.round(size * 0.8);
      potionAt = [col(0), upper];
      toggleW = size * 2 + gap;
      toggleAt = [(col(1) + col(2)) / 2, upper - size * 0.9 - gap];
      this.top = toggleAt[1] - size * 0.3;
    } else {
      size = Math.round(Math.max(44, Math.min(72, unit * 0.085)));
      const gap = Math.round(size * 0.14);
      const basicSize = Math.round(size * 0.72);
      toggleW = Math.round(size * 1.9);
      potionSize = size;
      const total = basicSize + gap * 2 + SLOTS * size + (SLOTS - 1) * gap + gap * 2 + potionSize + gap * 2 + toggleW;
      let x = width / 2 - total / 2;
      const y = height - pad - size / 2;
      basicAt = [x + basicSize / 2, y + (size - basicSize) / 2];
      x += basicSize + gap * 2;
      for (let i = 0; i < SLOTS; i++) {
        centers.push([x + size / 2, y]);
        x += size + gap;
      }
      x += gap;
      potionAt = [x + potionSize / 2, y];
      x += potionSize + gap * 2;
      toggleAt = [x + toggleW / 2, y];
      this.top = y - size / 2;
    }

    this.slots = centers.map(([x, y], i) => this.makeSlot(x, y, size, i));
    this.basic = this.makeSlot(basicAt[0], basicAt[1], Math.round(size * 0.72), -1);
    this.potion = this.makePotion(potionAt[0], potionAt[1], potionSize, !cluster);

    const toggleH = cluster ? Math.round(size * 0.5) : Math.round(size * 0.8);
    const toggleSize = Math.max(12, Math.round(toggleH * (cluster ? 0.42 : 0.3)));
    this.toggle = this.keep(kitFrame(this.scene, 'ui_icon_frame', toggleAt[0], toggleAt[1], toggleW, toggleH, kitScale(unit))).setDepth(this.depth);
    this.toggle
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.time.delayedCall(0, () => this.actions.toggleAuto()));
    this.toggleText = this.keep(this.scene.add.text(toggleAt[0], toggleAt[1] + (cluster ? 0 : toggleH * 0.08), '', textStyle(toggleSize, COLOR.text, '600')))
      .setOrigin(0.5)
      .setDepth(this.depth + 3);
    if (!cluster) {
      this.keep(this.scene.add.text(toggleAt[0], toggleAt[1] - toggleH / 2 + 2, t('skillbar.toggleKey'), textStyle(Math.max(10, toggleSize * 0.75), COLOR.muted)))
          .setOrigin(0.5, 0)
          .setDepth(this.depth + 3);
    }
  }

  update(world: World): void {
    const p = world.player;
    const dt = Math.min(0.1, this.scene.game.loop.delta / 1000);
    const auto = world.autoCast;
    if (auto !== this.shownAuto && this.toggleText && this.toggle) {
      this.shownAuto = auto;
      this.toggleText.setText(t(auto ? 'skillbar.auto' : 'skillbar.manual')).setColor(auto ? COLOR.text : COLOR.accent);
    }

    const back = this.back.clear();
    const front = this.front.clear();
    this.glow.clear();
    const pulse = 0.55 + 0.45 * Math.sin(this.scene.time.now / 160);
    const draw = (slot: Slot, skill: OwnedSkill | null, locked: boolean, unlockAt: number, manualSlot: boolean, timing = true) => {
      const { x, y, size, border } = slot;
      const half = size / 2;
      const inner = half - border;
      back.fillStyle(locked ? 0x16121f : COLOR.barBack, locked ? 0.75 : 0.85).fillRect(x - inner, y - inner, inner * 2, inner * 2);
      const maxed = !!skill && skill.level >= MAX_SKILL_LEVEL;
      slot.frame.setVisible(!maxed).setAlpha(locked ? 0.45 : 1);
      slot.maxFrame.setVisible(maxed);

      const id = skill ? skill.id : '';
      if (id !== slot.shownSkill) {
        slot.shownSkill = id;
        slot.icon.setVisible(!!skill);
        if (skill) slot.icon.setTexture(skillIconKey(skill.id)).setDisplaySize(size - border * 2, size - border * 2);
        slot.wasReady = false;
      }
      slot.lock?.setVisible(locked).setText(locked ? t('skillbar.unlockAt', { n: unlockAt }) : '');
      slot.key?.setVisible(!locked);
      if (slot.hit) slot.hit.input!.cursor = manualSlot && skill ? 'pointer' : 'default';

      if (!skill) {
        if (locked) drawLock(front, x, y - size * 0.1, size * 0.22);
        slot.seconds.setVisible(false);
        return;
      }

      // The basic attack fires every second or so; a sweep on it would only flicker.
      const ready = !timing || skill.timer <= 0.21 || skill.cooldown <= 0;
      if (ready && !slot.wasReady && timing) slot.flash = FLASH_TIME;
      slot.wasReady = ready;
      if (!ready) {
        const share = Math.min(1, skill.timer / skill.cooldown);
        front.fillStyle(0x0c0a12, 0.62).fillPoints(squareSweep(x, y, inner, share) as Phaser.Math.Vector2[], true);
      }
      slot.seconds.setVisible(!ready && skill.timer >= 1).setText(String(Math.ceil(skill.timer)));
      if (slot.flash > 0) {
        front.fillStyle(0xffffff, (slot.flash / FLASH_TIME) * 0.55).fillRect(x - inner, y - inner, inner * 2, inner * 2);
        slot.flash = Math.max(0, slot.flash - dt);
      }
      // Manual mode: a ready skill glows gold, asking to be pressed.
      if (manualSlot && ready) this.glow.lineStyle(3, EDGE.ready, pulse).strokeRect(x - half - 2, y - half - 2, size + 4, size + 4);
      // Max form: the bright frame, with a spark running around it.
      if (maxed) {
        const [sx, sy] = squareEdgePoint(x, y, half - border / 2, (this.scene.time.now / 1400) % 1);
        this.glow.fillStyle(0xffffff, 0.95).fillCircle(sx, sy, Math.max(1.5, size * 0.035));
      }
      // Five level dots along the bottom, inside the frame (all orange once maxed).
      const dot = Math.max(2, size * 0.045);
      for (let k = 0; k < 5; k++) {
        const dx = x + (k - 2) * dot * 3;
        const dy = y + inner - dot * 1.8;
        front.fillStyle(0x0c0a12, 0.85).fillCircle(dx, dy, dot + 1);
        front.fillStyle(maxed ? 0xff9a3d : k < skill.level ? 0xffd166 : 0x4a4060, 1).fillCircle(dx, dy, dot);
      }
    };

    if (this.basic) draw(this.basic, p.basic, false, 0, false, false);
    this.slots.forEach((slot, i) => {
      const locked = i >= p.slots;
      const skill = p.skills[i] ?? null;
      // Auras work all the time: no cooldown sweep and no "press me" glow.
      const aura = !!skill && SKILLS[skill.id].kind === 'aura';
      draw(slot, skill, locked, SLOT_LEVELS[i] ?? 0, !auto && !aura, !aura);
    });
    if (this.potion) this.drawPotion(this.potion, world, pulse, dt);
  }

  private drawPotion(slot: PotionSlot, world: World, pulse: number, dt: number): void {
    const p = world.player;
    const { x, y, size, border } = slot;
    const half = size / 2;
    const inner = half - border;
    const back = this.back;
    const front = this.front;
    const empty = p.potions <= 0;
    back.fillStyle(empty ? 0x16121f : COLOR.barBack, empty ? 0.75 : 0.85).fillRect(x - inner, y - inner, inner * 2, inner * 2);
    slot.frame.setAlpha(empty ? 0.45 : 1);
    slot.icon.setAlpha(empty ? 0.35 : 1);
    slot.count.setText(`×${p.potions}`).setColor(empty ? COLOR.muted : COLOR.text);

    const cooling = p.potionTimer > 0;
    const ready = !empty && !cooling;
    if (ready && !slot.wasReady) slot.flash = FLASH_TIME;
    slot.wasReady = ready;
    if (cooling) {
      const share = Math.min(1, p.potionTimer / POTION.cooldown);
      front.fillStyle(0x0c0a12, 0.62).fillPoints(squareSweep(x, y, inner, share) as Phaser.Math.Vector2[], true);
    }
    slot.seconds.setVisible(cooling && p.potionTimer >= 1).setText(String(Math.ceil(p.potionTimer)));
    if (slot.flash > 0) {
      front.fillStyle(0xffffff, (slot.flash / FLASH_TIME) * 0.55).fillRect(x - inner, y - inner, inner * 2, inner * 2);
      slot.flash = Math.max(0, slot.flash - dt);
    }
    // Low on HP with a bottle ready: the slot glows green, asking to be pressed.
    if (ready && p.hp < p.maxHp * POTION_HINT_HP) {
      this.glow.lineStyle(3, EDGE.potion, pulse).strokeRect(x - half - 2, y - half - 2, size + 4, size + 4);
    }
  }

  private makePotion(x: number, y: number, size: number, showKey: boolean): PotionSlot {
    const icon = this.keep(this.scene.add.image(x, y - size * 0.04, itemIconKey('potion'))).setDepth(this.depth + 1);
    icon.setDisplaySize(size * 0.68, size * 0.68);
    const { px, border } = slotScale(size);
    const frame = this.keep(kitFrame(this.scene, 'ui_slot_skill', x, y, size, size, px)).setDepth(this.depth + 2);
    const small = Math.max(10, Math.round(size * 0.22));
    const count = this.keep(
      this.scene.add.text(x + size / 2 - 3, y + size / 2 - 1, '', textStyle(Math.max(11, Math.round(size * 0.26)), COLOR.text, '600', { stroke: '#0c0a12', strokeThickness: 3 })),
    )
      .setOrigin(1, 1)
      .setDepth(this.depth + 3);
    const secondsSize = Math.max(13, Math.round(size * 0.36));
    const seconds = this.keep(
      this.scene.add.text(x, y, '', textStyle(secondsSize, COLOR.text, '600', { stroke: '#0c0a12', strokeThickness: 4 })),
    )
      .setOrigin(0.5)
      .setDepth(this.depth + 3)
      .setVisible(false);
    if (showKey) {
      this.keep(
        this.scene.add.text(x - size / 2 + 4, y - size / 2 + 2, t('skillbar.potionKey'), textStyle(small, COLOR.text, '600', { stroke: '#0c0a12', strokeThickness: 3 })),
      ).setDepth(this.depth + 3);
    }
    const hit = this.keep(this.scene.add.rectangle(x, y, size, size, 0x000000, 0.001)).setDepth(this.depth + 4);
    hit.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.actions.drink());
    return { x, y, size, border, frame, icon, count, seconds, wasReady: false, flash: 0 };
  }

  private makeSlot(x: number, y: number, size: number, index: number): Slot {
    const icon = this.keep(this.scene.add.image(x, y, '__DEFAULT')).setDepth(this.depth + 1).setVisible(false);
    const { px, border } = slotScale(size);
    const frame = this.keep(kitFrame(this.scene, 'ui_slot_skill', x, y, size, size, px)).setDepth(this.depth + 2);
    const maxFrame = this.keep(kitFrame(this.scene, 'ui_slot_skill_max', x, y, size, size, px)).setDepth(this.depth + 2).setVisible(false);
    const secondsSize = Math.max(13, Math.round(size * 0.36));
    const seconds = this.keep(
      this.scene.add.text(x, y, '', textStyle(secondsSize, COLOR.text, '600', { stroke: '#0c0a12', strokeThickness: 4 })),
    )
      .setOrigin(0.5)
      .setDepth(this.depth + 3)
      .setVisible(false);
    let key: Phaser.GameObjects.Text | null = null;
    let lock: Phaser.GameObjects.Text | null = null;
    let hit: Phaser.GameObjects.Rectangle | null = null;
    if (index >= 0) {
      const small = Math.max(10, Math.round(size * 0.22));
      key = this.keep(
        this.scene.add.text(x - size / 2 + 4, y - size / 2 + 2, String(index + 1), textStyle(small, COLOR.text, '600', { stroke: '#0c0a12', strokeThickness: 3 })),
      ).setDepth(this.depth + 3);
      lock = this.keep(this.scene.add.text(x, y + size * 0.22, '', textStyle(small, COLOR.muted, '600')))
        .setOrigin(0.5)
        .setDepth(this.depth + 3)
        .setVisible(false);
      // Tapping or clicking a slot uses the skill in manual mode (and keeps the tap away from the joystick).
      hit = this.keep(this.scene.add.rectangle(x, y, size, size, 0x000000, 0.001)).setDepth(this.depth + 4);
      hit.setInteractive().on('pointerdown', () => this.actions.cast(index));
    }
    return { x, y, size, border, frame, maxFrame, icon, seconds, key, lock, hit, shownSkill: '', wasReady: false, flash: 0 };
  }

  private keep<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.objects.push(object);
    return this.add(object);
  }
}

/** Big slots show the frame at 2 screen pixels per art pixel; small ones at 1, so the icon keeps its room. */
function slotScale(size: number): { px: number; border: number } {
  const px = size >= 60 ? 2 : 1;
  return { px, border: SLOT_BORDER * px };
}

/**
 * The part of a square (center x,y, half-size h) still cooling down: a clockwise sweep from 12 o'clock
 * covering `share` of the turn, clipped to the square so the corners are shaded too.
 */
function squareSweep(x: number, y: number, h: number, share: number): Phaser.Types.Math.Vector2Like[] {
  const points: Phaser.Types.Math.Vector2Like[] = [{ x, y }];
  // The sweep shows the time left, so it starts where the elapsed part ends and runs to 12 o'clock.
  const start = -Math.PI / 2 + (1 - share) * Math.PI * 2;
  const end = Math.PI * 1.5;
  // Straight edges between the start, every corner inside the sweep, and the end.
  const angles = [start];
  for (let corner = -Math.PI * 0.75; corner < end; corner += Math.PI / 2) if (corner > start) angles.push(corner);
  angles.push(end);
  for (const a of angles) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const scale = h / Math.max(Math.abs(c), Math.abs(s));
    points.push({ x: x + c * scale, y: y + s * scale });
  }
  return points;
}

/** A small padlock for slots that are not open yet. */
function drawLock(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number): void {
  g.lineStyle(Math.max(2, size * 0.18), 0x9d93b8, 1);
  g.beginPath();
  g.arc(x, y - size * 0.15, size * 0.38, Math.PI, 0, false);
  g.strokePath();
  g.fillStyle(0x9d93b8, 1).fillRoundedRect(x - size * 0.55, y - size * 0.15, size * 1.1, size * 0.8, size * 0.12);
  g.fillStyle(0x16121f, 1).fillCircle(x, y + size * 0.2, size * 0.12);
}

/** A point on a square's edge, `share` (0–1) of the way round clockwise from the top-left corner. */
function squareEdgePoint(cx: number, cy: number, half: number, share: number): [number, number] {
  const side = share * 4;
  const f = side % 1;
  if (side < 1) return [cx - half + 2 * half * f, cy - half];
  if (side < 2) return [cx + half, cy - half + 2 * half * f];
  if (side < 3) return [cx + half - 2 * half * f, cy + half];
  return [cx - half, cy + half - 2 * half * f];
}
