import type Phaser from 'phaser';
import { SKILLS } from '../data/skills';
import { t } from '../i18n';
import { SLOT_LEVELS } from '../sim/progression';
import type { OwnedSkill } from '../sim/types';
import type { World } from '../sim/world';
import { skillIconKey } from './assets';
import { COLOR, textStyle } from './ui';

export interface SkillBarActions {
  cast(slot: number): void;
  toggleAuto(): void;
  autoCast(): boolean;
}

const SLOTS = 4;
/** Seconds of white flash when a skill becomes ready. */
const FLASH_TIME = 0.35;
const EDGE = { idle: 0x5a4a8a, ready: 0xffd166, locked: 0x3a3152 };

interface Slot {
  /** Center and size on screen. */
  x: number;
  y: number;
  size: number;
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
 * four skill slots that open with the in-run level, and the auto/manual switch. Each slot shows the
 * skill icon, a dark sweep for the cooldown with the seconds left, a flash when ready, the key 1–4 and
 * five level dots. On a phone held upright the slots become a bigger 2×2 block at the bottom right,
 * next to the thumb, while the left side stays free for the joystick.
 */
export class SkillBar {
  private back: Phaser.GameObjects.Graphics;
  private front: Phaser.GameObjects.Graphics;
  private basic: Slot | null = null;
  private slots: Slot[] = [];
  private toggle: Phaser.GameObjects.Rectangle | null = null;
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
    this.front = add(scene.add.graphics()).setDepth(depth + 2);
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
    let toggleAt: [number, number];
    let toggleW: number;
    if (cluster) {
      // Phone upright: a 2×2 block of big buttons at the bottom right.
      size = Math.round(Math.max(56, Math.min(84, unit * 0.18)));
      const gap = Math.round(size * 0.18);
      const right = width - pad - size / 2;
      const bottom = height - pad - size / 2;
      centers.push([right - size - gap, bottom - size - gap], [right, bottom - size - gap], [right - size - gap, bottom], [right, bottom]);
      basicAt = [right - size * 2 - gap * 2 + size * 0.14, bottom + size * 0.14];
      toggleW = size * 2 + gap;
      toggleAt = [right - (size + gap) / 2, bottom - size * 2 - gap * 2 + size * 0.1];
      this.top = toggleAt[1] - size * 0.3;
    } else {
      size = Math.round(Math.max(44, Math.min(72, unit * 0.085)));
      const gap = Math.round(size * 0.14);
      const basicSize = Math.round(size * 0.72);
      toggleW = Math.round(size * 1.9);
      const total = basicSize + gap * 2 + SLOTS * size + (SLOTS - 1) * gap + gap * 2 + toggleW;
      let x = width / 2 - total / 2;
      const y = height - pad - size / 2;
      basicAt = [x + basicSize / 2, y + (size - basicSize) / 2];
      x += basicSize + gap * 2;
      for (let i = 0; i < SLOTS; i++) {
        centers.push([x + size / 2, y]);
        x += size + gap;
      }
      x += gap;
      toggleAt = [x + toggleW / 2, y];
      this.top = y - size / 2;
    }

    this.slots = centers.map(([x, y], i) => this.makeSlot(x, y, size, i));
    this.basic = this.makeSlot(basicAt[0], basicAt[1], Math.round(size * 0.72), -1);

    const toggleH = cluster ? Math.round(size * 0.5) : Math.round(size * 0.8);
    const toggleSize = Math.max(12, Math.round(toggleH * (cluster ? 0.42 : 0.3)));
    this.toggle = this.keep(this.scene.add.rectangle(toggleAt[0], toggleAt[1], toggleW, toggleH, COLOR.button, 0.9))
      .setStrokeStyle(2, COLOR.panelEdge)
      .setDepth(this.depth);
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
      this.toggle.setStrokeStyle(2, auto ? COLOR.panelEdge : COLOR.buttonEdge);
    }

    const back = this.back.clear();
    const front = this.front.clear();
    const pulse = 0.55 + 0.45 * Math.sin(this.scene.time.now / 160);
    const draw = (slot: Slot, skill: OwnedSkill | null, locked: boolean, unlockAt: number, manualSlot: boolean, timing = true) => {
      const { x, y, size } = slot;
      const half = size / 2;
      back.fillStyle(locked ? 0x16121f : COLOR.barBack, locked ? 0.75 : 0.85).fillRoundedRect(x - half, y - half, size, size, size * 0.16);

      const id = skill ? skill.id : '';
      if (id !== slot.shownSkill) {
        slot.shownSkill = id;
        slot.icon.setVisible(!!skill);
        if (skill) slot.icon.setTexture(skillIconKey(skill.id)).setDisplaySize(size - 4, size - 4);
        slot.wasReady = false;
      }
      slot.lock?.setVisible(locked).setText(locked ? t('skillbar.unlockAt', { n: unlockAt }) : '');
      slot.key?.setVisible(!locked);
      if (slot.hit) slot.hit.input!.cursor = manualSlot && skill ? 'pointer' : 'default';

      if (!skill) {
        front.lineStyle(2, locked ? EDGE.locked : EDGE.idle, 0.9).strokeRoundedRect(x - half, y - half, size, size, size * 0.16);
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
        front.fillStyle(0x0c0a12, 0.62).fillPoints(squareSweep(x, y, half - 2, share) as Phaser.Math.Vector2[], true);
      }
      slot.seconds.setVisible(!ready && skill.timer >= 1).setText(String(Math.ceil(skill.timer)));
      if (slot.flash > 0) {
        front.fillStyle(0xffffff, (slot.flash / FLASH_TIME) * 0.55).fillRoundedRect(x - half + 2, y - half + 2, size - 4, size - 4, size * 0.14);
        slot.flash = Math.max(0, slot.flash - dt);
      }
      // Manual mode: a ready skill glows gold, asking to be pressed.
      if (manualSlot && ready) front.lineStyle(3, EDGE.ready, pulse).strokeRoundedRect(x - half - 1, y - half - 1, size + 2, size + 2, size * 0.18);
      // Five level dots along the bottom edge.
      const dot = Math.max(2, size * 0.045);
      for (let k = 0; k < 5; k++) {
        const dx = x + (k - 2) * dot * 3;
        const dy = y + half - dot * 2.2;
        front.fillStyle(0x0c0a12, 0.85).fillCircle(dx, dy, dot + 1);
        front.fillStyle(k < skill.level ? 0xffd166 : 0x4a4060, 1).fillCircle(dx, dy, dot);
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
  }

  private makeSlot(x: number, y: number, size: number, index: number): Slot {
    const icon = this.keep(this.scene.add.image(x, y, '__DEFAULT')).setDepth(this.depth + 1).setVisible(false);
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
    return { x, y, size, icon, seconds, key, lock, hit, shownSkill: '', wasReady: false, flash: 0 };
  }

  private keep<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.objects.push(object);
    return this.add(object);
  }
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
