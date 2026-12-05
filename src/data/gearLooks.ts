import type { ClassId } from './classes';
import type { GearBaseId } from './gear';

/**
 * How worn gear looks on the hero (docs/06-items-economy.md "แสดงของที่สวมบนตัวละคร"). Only ids and colors
 * live here; src/render/heroGear.ts draws them. Owned by the paper-doll work: the gear catalog itself
 * (src/data/gear.ts) and the sets (src/data/sets.ts) belong to the gear-economy work.
 *
 * - A weapon look is a shape plus colors. Until Codex delivers `wpn_<look>.png` the game draws the shape in code.
 * - A hat look is a shape plus colors, likewise with `hat_<look>.png`.
 * - Armour, legs and boots are recolors: an outfit palette replaces the class art's own clothing colors.
 *   Every piece of one set uses the same outfit, so a full set reads as one outfit. Plain gear stays plain;
 *   set and rare pieces get the richer palettes.
 * - Rings show nothing. An id with no look here (new gear the catalog adds later) shows the class's own look,
 *   so nothing breaks: add a line here to give it one.
 */

/** Ramps run dark → light. */
type Ramp2 = readonly [string, string];
type Ramp3 = readonly [string, string, string];
type Ramp4 = readonly [string, string, string, string];

// ---------------------------------------------------------------- weapons

export type WeaponShape = 'sword' | 'greatsword' | 'axe' | 'club' | 'dagger' | 'wand' | 'staff' | 'mace' | 'hammer' | 'bow';

export interface WeaponLook {
  shape: WeaponShape;
  /** Blade, head or staff top. */
  metal: Ramp4;
  /** Grip, handle or shaft. */
  grip: Ramp2;
  /** Guard, pommel and bands. */
  trim: Ramp2;
  /** Gem, crystal or orb, when the shape has one. */
  gem?: Ramp2;
}

const STEEL: Ramp4 = ['#716374', '#a699ad', '#d0c7d4', '#fff8ed'];
const BRIGHT_STEEL: Ramp4 = ['#4a5a7a', '#8fa3c8', '#c8d8f0', '#ffffff'];
const DARK_STEEL: Ramp4 = ['#3a3448', '#5e5672', '#8f86a3', '#c9c2d8'];
const GOLD: Ramp4 = ['#9a5a12', '#e09a24', '#ffd34d', '#fff4b8'];
const OAK: Ramp4 = ['#4b2b33', '#794939', '#aa6747', '#d89269'];
const WOOD_GRIP: Ramp2 = ['#4b2b33', '#794939'];
const LEATHER_GRIP: Ramp2 = ['#5b302c', '#813e31'];
const GOLD_TRIM: Ramp2 = ['#c97a1a', '#ffbf2d'];
const BRASS_TRIM: Ramp2 = ['#8a5a1c', '#c99232'];
const IRON_TRIM: Ramp2 = ['#5e5672', '#a699ad'];

export const WEAPON_LOOKS = {
  // Warrior. sword_iron is the sword drawn into the Warrior's own sheets.
  sword_iron: { shape: 'sword', metal: STEEL, grip: LEATHER_GRIP, trim: GOLD_TRIM },
  sword_knight: { shape: 'sword', metal: BRIGHT_STEEL, grip: ['#1d2a63', '#2f4fa6'], trim: GOLD_TRIM, gem: ['#1d2a63', '#4c86d9'] },
  sword_slime: { shape: 'sword', metal: ['#2f7a40', '#4fae58', '#94dc86', '#e8ffe0'], grip: ['#3e2418', '#86553a'], trim: ['#2f7a40', '#7ee05a'], gem: ['#4fbf3a', '#c8f7b0'] },
  greatsword_iron: { shape: 'greatsword', metal: DARK_STEEL, grip: LEATHER_GRIP, trim: IRON_TRIM },
  greatsword_sun: { shape: 'greatsword', metal: GOLD, grip: ['#691d2c', '#ce313e'], trim: ['#941e2d', '#ce313e'], gem: ['#e0501a', '#ffb36b'] },
  axe_battle: { shape: 'axe', metal: ['#4a4a58', '#8a8a9a', '#c8c8d4', '#f4f4fa'], grip: ['#5f3825', '#86553a'], trim: ['#3e2418', '#ab7a4a'] },
  club_chief: { shape: 'club', metal: ['#3e2418', '#6a4026', '#9a6a3e', '#c9a06a'], grip: ['#2a1a10', '#5f3825'], trim: IRON_TRIM },
  // Mage. staff_oak is the staff drawn into the Mage's own sheets.
  wand_oak: { shape: 'wand', metal: OAK, grip: WOOD_GRIP, trim: BRASS_TRIM, gem: ['#606fb6', '#cfc6d5'] },
  wand_crystal: { shape: 'wand', metal: ['#2f4fa6', '#4c86d9', '#9de1ff', '#ffffff'], grip: ['#352a49', '#695281'], trim: ['#9895aa', '#cfc6d5'], gem: ['#4c86d9', '#9de1ff'] },
  staff_oak: { shape: 'staff', metal: OAK, grip: WOOD_GRIP, trim: ['#4b2b33', '#aa6747'], gem: ['#606fb6', '#cfc6d5'] },
  staff_slime: { shape: 'staff', metal: ['#2f7a40', '#4fae58', '#94dc86', '#e8ffe0'], grip: ['#3e2418', '#6a4026'], trim: ['#2f7a40', '#7ee05a'], gem: ['#4fbf3a', '#c8f7b0'] },
  staff_arcane: { shape: 'staff', metal: ['#1d2a63', '#2f4fa6', '#4c86d9', '#9de1ff'], grip: ['#24172e', '#4a3f66'], trim: GOLD_TRIM, gem: ['#7a4ad9', '#c9b6ff'] },
  staff_star: { shape: 'staff', metal: GOLD, grip: ['#352a49', '#695281'], trim: GOLD_TRIM, gem: ['#ffd34d', '#fffbe0'] },
  // Daggers (the Meadow Bandit set's dagger any class can wear now; the rest wait for the Assassin).
  dagger_bandit: { shape: 'dagger', metal: ['#4a4a58', '#8a8a9a', '#c8c8d4', '#ffffff'], grip: ['#2f4a2a', '#6a8a4a'], trim: BRASS_TRIM },
  dagger_iron: { shape: 'dagger', metal: STEEL, grip: LEATHER_GRIP, trim: IRON_TRIM },
  dagger_steel: { shape: 'dagger', metal: BRIGHT_STEEL, grip: ['#24172e', '#4a3f66'], trim: IRON_TRIM },
  dagger_twin: { shape: 'dagger', metal: BRIGHT_STEEL, grip: ['#5c1414', '#962424'], trim: GOLD_TRIM },
  dagger_shadow: { shape: 'dagger', metal: ['#24172e', '#4b2a80', '#9a6ae0', '#e3c2ff'], grip: ['#17141f', '#2a2638'], trim: ['#4b2a80', '#9a6ae0'], gem: ['#7a4ad9', '#e3c2ff'] },
  // Cleric (not playable yet).
  mace_wood: { shape: 'mace', metal: OAK, grip: WOOD_GRIP, trim: BRASS_TRIM },
  mace_iron: { shape: 'mace', metal: STEEL, grip: LEATHER_GRIP, trim: GOLD_TRIM },
  hammer_holy: { shape: 'hammer', metal: ['#8a8a9a', '#c8c8d4', '#f4f4fa', '#ffffff'], grip: WOOD_GRIP, trim: GOLD_TRIM, gem: ['#e09a24', '#ffd34d'] },
  hammer_sun: { shape: 'hammer', metal: GOLD, grip: ['#f4ead0', '#ffffff'], trim: ['#c97a1a', '#ffbf2d'], gem: ['#e0501a', '#ffd34d'] },
  // Archer (not playable yet).
  bow_short: { shape: 'bow', metal: OAK, grip: LEATHER_GRIP, trim: ['#cfc6d5', '#fff8ed'] },
  bow_long: { shape: 'bow', metal: ['#3e2418', '#5f3825', '#86553a', '#ad7a55'], grip: ['#1c4a2a', '#2f7a40'], trim: ['#cfc6d5', '#fff8ed'] },
  bow_hunter: { shape: 'bow', metal: ['#2a3a1a', '#4a6a2a', '#7a9a4a', '#b8d08a'], grip: LEATHER_GRIP, trim: ['#cfc6d5', '#fff8ed'] },
  bow_feather: { shape: 'bow', metal: ['#1d4a63', '#2f7aa6', '#7ec8e8', '#e8fbff'], grip: ['#f4ead0', '#ffffff'], trim: ['#cfc6d5', '#fff8ed'], gem: ['#4c86d9', '#ffffff'] },
} satisfies Record<string, WeaponLook>;

export type WeaponLookId = keyof typeof WEAPON_LOOKS;

// ---------------------------------------------------------------- hats

export type HatShape = 'helm' | 'hornHelm' | 'headband' | 'bandana' | 'circlet' | 'cap' | 'crown' | 'veil' | 'pointHat' | 'brimHat' | 'featherCap' | 'hood';

export interface HatLook {
  shape: HatShape;
  main: Ramp3;
  trim: Ramp2;
  gem?: Ramp2;
}

export const HAT_LOOKS = {
  helm_iron: { shape: 'helm', main: ['#716374', '#a699ad', '#d0c7d4'], trim: ['#4a4552', '#fff8ed'] },
  helm_horned: { shape: 'hornHelm', main: ['#5e5672', '#8f86a3', '#c9c2d8'], trim: ['#b8a07a', '#f4ead0'] },
  helm_caravan: { shape: 'helm', main: ['#7a4a1a', '#b8762a', '#e8b25a'], trim: ['#1d4a63', '#2f7aa6'] },
  // The Mage's own wizard hat (drawn into the Mage sheets).
  hat_cloth: { shape: 'pointHat', main: ['#352a49', '#4a3f66', '#695281'], trim: ['#4b2b33', '#794939'] },
  hat_wizard: { shape: 'pointHat', main: ['#1d2a63', '#2f4fa6', '#4c86d9'], trim: ['#c97a1a', '#ffd34d'], gem: ['#e09a24', '#fff4b8'] },
  headband_leather: { shape: 'headband', main: ['#4b2b33', '#794939', '#aa6747'], trim: ['#4b2b33', '#aa6747'] },
  headband_bandit: { shape: 'bandana', main: ['#2f4a2a', '#4a6a3a', '#6a8a4a'], trim: ['#2f4a2a', '#8aa860'] },
  circlet_silver: { shape: 'circlet', main: ['#716374', '#c8c8d4', '#ffffff'], trim: ['#716374', '#d0c7d4'], gem: ['#2f4fa6', '#8cc4f5'] },
  cap_mushroom: { shape: 'cap', main: ['#8a2626', '#c8443a', '#e8705a'], trim: ['#d8c8a8', '#fff4e0'] },
  crown_slime: { shape: 'crown', main: ['#9a5a12', '#e09a24', '#ffd34d'], trim: ['#9a5a12', '#fff4b8'], gem: ['#4fbf3a', '#c8f7b0'] },
  veil_queen: { shape: 'veil', main: ['#7a2a52', '#c04f86', '#ec85b2'], trim: ['#9a5a12', '#ffd34d'], gem: ['#b070e0', '#e3c2ff'] },
  hat_chief: { shape: 'brimHat', main: ['#3e2418', '#6a4026', '#9a6a3e'], trim: ['#941e2d', '#ce313e'], gem: ['#cfc6d5', '#ffffff'] },
  hood_leather: { shape: 'hood', main: ['#3e2418', '#5f3825', '#86553a'], trim: ['#3e2418', '#ad7a55'] },
  hood_shadow: { shape: 'hood', main: ['#17141f', '#2a2638', '#433d57'], trim: ['#4b2a80', '#9a6ae0'] },
  hood_sun: { shape: 'hood', main: ['#b8b0a0', '#e8e0d0', '#ffffff'], trim: ['#c97a1a', '#ffd34d'] },
  hat_feather: { shape: 'featherCap', main: ['#1c4a2a', '#2f7a40', '#4fae58'], trim: ['#c8443a', '#f2744c'] },
} satisfies Record<string, HatLook>;

export type HatLookId = keyof typeof HAT_LOOKS;

/** Hats that sit over the hair (the hair above their brim is hidden); the others sit on top of it. */
export const HAT_HIDES_HAIR: Readonly<Record<HatShape, boolean>> = {
  helm: true,
  hornHelm: true,
  headband: false,
  bandana: true,
  circlet: false,
  cap: true,
  crown: false,
  veil: false,
  pointHat: true,
  brimHat: true,
  featherCap: true,
  hood: true,
};

// ---------------------------------------------------------------- outfits (armour, legs, boots)

export interface OutfitLook {
  /** The main material: metal plates on the Warrior, the robe cloth on the Mage. */
  main: Ramp4;
  /** The second material: the Warrior's red tabard and cape, the Mage's leather straps and satchel. */
  accent: Ramp3;
  /** Gold trim and buckles. */
  trim: Ramp2;
}

export const OUTFIT_LOOKS = {
  // The Warrior's own colors (armorIron, greavesIron, bootsIron).
  iron: { main: ['#716374', '#a699ad', '#d0c7d4', '#fff8ed'], accent: ['#691d2c', '#941e2d', '#ce313e'], trim: ['#c97a1a', '#ffbf2d'] },
  // The Mage's own colors (robeCloth).
  robe: { main: ['#352a49', '#4a3f66', '#695281', '#9895aa'], accent: ['#4b2b33', '#794939', '#aa6747'], trim: ['#8a5a1c', '#c99232'] },
  // Plain gear any class can wear.
  leather: { main: ['#3e2418', '#5f3825', '#86553a', '#ad7a55'], accent: ['#2a3a2a', '#3e5a3a', '#5a7a4a'], trim: ['#5a3a1a', '#9a6a2a'] },
  plain: { main: ['#5a4a3a', '#8a7458', '#b8a07a', '#e0d0b0'], accent: ['#3e2418', '#5f3825', '#86553a'], trim: ['#6a5a3a', '#a08a5a'] },
  // Caravan Guard set: bronze plates, sea-blue cloth.
  caravan: { main: ['#5a3a1a', '#9a622a', '#d8a050', '#ffe0a0'], accent: ['#12324a', '#1d4a63', '#2f7aa6'], trim: ['#8a5a1c', '#ffd34d'] },
  // Stage rares and legendaries.
  wagon: { main: ['#5a4630', '#8a7050', '#b89a6a', '#e8d4a8'], accent: ['#4a1c14', '#7a3a24', '#a8583a'], trim: ['#5a3a1a', '#c99232'] },
  forest: { main: ['#1c3a24', '#2f5a34', '#4a8048', '#86b870'], accent: ['#3e2418', '#5f3825', '#86553a'], trim: ['#8a6a1c', '#d8b84a'] },
  moss: { main: ['#3a4a3a', '#5a6e52', '#7e9a6a', '#b8d098'], accent: ['#1c3a24', '#2f5a34', '#4a8048'], trim: ['#5e5672', '#a699ad'] },
  traveler: { main: ['#4a3e2a', '#6e5e3e', '#9a865a', '#c8b484'], accent: ['#2a3a4a', '#3e566e', '#5a7a9a'], trim: ['#5a3a1a', '#9a6a2a'] },
  spore: { main: ['#3a1c4a', '#5e2e72', '#8a4aa0', '#c08ad8'], accent: ['#1c4a4a', '#2a7272', '#4aa8a0'], trim: ['#9a5a12', '#ffd34d'] },
  chief: { main: ['#2a1a1a', '#4a2a26', '#6e4036', '#9a6450'], accent: ['#5c1414', '#962424', '#cf3d2e'], trim: ['#9a5a12', '#ffd34d'] },
  plate: { main: ['#4a5a7a', '#8fa3c8', '#c8d8f0', '#ffffff'], accent: ['#12245a', '#1d3a8a', '#2f5ac8'], trim: ['#c97a1a', '#ffd34d'] },
  arcane: { main: ['#14183a', '#1d2a63', '#2f4fa6', '#6a8ad9'], accent: ['#4b2b33', '#794939', '#aa6747'], trim: ['#c97a1a', '#ffd34d'] },
  silk: { main: ['#3a2450', '#5a3a7a', '#8a62b0', '#c8a8e8'], accent: ['#3e2418', '#5f3825', '#86553a'], trim: ['#9895aa', '#f1ecf5'] },
  swift: { main: ['#1d4a63', '#2f7aa6', '#5ab4e0', '#b8ecff'], accent: ['#12324a', '#1d4a63', '#2f7aa6'], trim: ['#cfc6d5', '#ffffff'] },
  wind: { main: ['#2a5a5a', '#4a8a86', '#86c8bc', '#e0fff4'], accent: ['#1c3a3a', '#2a5a5a', '#4a8a86'], trim: ['#cfc6d5', '#ffffff'] },
  alpha: { main: ['#3a3a48', '#5e5e6e', '#9a9aa8', '#d8d8e0'], accent: ['#2a2a36', '#4a4a58', '#6a6a78'], trim: ['#c97a1a', '#ffd23a'] },
  // Classes that are not playable yet: their palettes are ready for when they are.
  ranger: { main: ['#2a3a1a', '#3e5a2a', '#5a7e3a', '#8aae5a'], accent: ['#3e2418', '#5f3825', '#86553a'], trim: ['#5a3a1a', '#9a6a2a'] },
  shadow: { main: ['#17141f', '#2a2638', '#433d57', '#6a6385'], accent: ['#2a1640', '#4b2a80', '#7a4ad9'], trim: ['#5e5672', '#a699ad'] },
  linen: { main: ['#8a8070', '#b8b0a0', '#e0d8c8', '#fffaf0'], accent: ['#5a4a3a', '#8a7458', '#b8a07a'], trim: ['#c97a1a', '#ffd34d'] },
  holy: { main: ['#9a9488', '#d0ccc0', '#f4f0e8', '#ffffff'], accent: ['#9a5a12', '#e09a24', '#ffd34d'], trim: ['#c97a1a', '#fff4b8'] },
} satisfies Record<string, OutfitLook>;

export type OutfitLookId = keyof typeof OUTFIT_LOOKS;

// ---------------------------------------------------------------- left hand (shown once the shield-free body art exists)

export type OffhandShape = 'roundShield' | 'towerShield' | 'buckler' | 'book' | 'quiver' | 'knife';

export interface OffhandLook {
  shape: OffhandShape;
  main: Ramp3;
  trim: Ramp2;
  /** The emblem in the middle (our own sun emblem on holy pieces, docs/01-art-bible.md). */
  emblem?: Ramp2;
}

export const OFFHAND_LOOKS = {
  // The Warrior's own shield (drawn into the Warrior sheets).
  shield_wood: { shape: 'roundShield', main: ['#691d2c', '#941e2d', '#ce313e'], trim: ['#a699ad', '#d0c7d4'], emblem: ['#c97a1a', '#ffbf2d'] },
  shield_tower: { shape: 'towerShield', main: ['#4a5a7a', '#8fa3c8', '#c8d8f0'], trim: ['#c97a1a', '#ffd34d'], emblem: ['#1d3a8a', '#2f5ac8'] },
  buckler_sun: { shape: 'buckler', main: ['#9a9488', '#d0ccc0', '#f4f0e8'], trim: ['#c97a1a', '#ffd34d'], emblem: ['#e09a24', '#ffd34d'] },
  shield_holy: { shape: 'roundShield', main: ['#d0ccc0', '#f4f0e8', '#ffffff'], trim: ['#c97a1a', '#ffd34d'], emblem: ['#e09a24', '#ffd34d'] },
  book_spell: { shape: 'book', main: ['#4b2b33', '#794939', '#aa6747'], trim: ['#8a5a1c', '#c99232'] },
  tome_arcane: { shape: 'book', main: ['#14183a', '#1d2a63', '#2f4fa6'], trim: ['#c97a1a', '#ffd34d'], emblem: ['#7a4ad9', '#c9b6ff'] },
  quiver_leather: { shape: 'quiver', main: ['#3e2418', '#5f3825', '#86553a'], trim: ['#cfc6d5', '#fff8ed'] },
  quiver_hunter: { shape: 'quiver', main: ['#2a3a1a', '#3e5a2a', '#5a7e3a'], trim: ['#c8443a', '#f2744c'] },
  knife_parry: { shape: 'knife', main: ['#716374', '#a699ad', '#d0c7d4'], trim: IRON_TRIM },
  knife_throwing: { shape: 'knife', main: ['#4a5a7a', '#8fa3c8', '#c8d8f0'], trim: ['#24172e', '#4a3f66'] },
} satisfies Record<string, OffhandLook>;

export type OffhandLookId = keyof typeof OFFHAND_LOOKS;

// ---------------------------------------------------------------- which item shows which look

/** Right-hand items → weapon looks. */
export const ITEM_WEAPON: Partial<Record<GearBaseId, WeaponLookId>> = {
  swordIron: 'sword_iron',
  swordKnight: 'sword_knight',
  swordSlime: 'sword_slime',
  greatswordIron: 'greatsword_iron',
  greatswordSun: 'greatsword_sun',
  axeBattle: 'axe_battle',
  clubChief: 'club_chief',
  wandOak: 'wand_oak',
  wandCrystal: 'wand_crystal',
  staffOak: 'staff_oak',
  staffSlime: 'staff_slime',
  staffArcane: 'staff_arcane',
  staffStar: 'staff_star',
  daggerBandit: 'dagger_bandit',
  daggerIron: 'dagger_iron',
  daggerSteel: 'dagger_steel',
  daggerTwin: 'dagger_twin',
  daggerShadow: 'dagger_shadow',
  maceWood: 'mace_wood',
  maceIron: 'mace_iron',
  hammerHoly: 'hammer_holy',
  hammerSun: 'hammer_sun',
  bowShort: 'bow_short',
  bowLong: 'bow_long',
  bowHunter: 'bow_hunter',
  bowFeather: 'bow_feather',
};

/** Left-hand items → offhand looks. */
export const ITEM_OFFHAND: Partial<Record<GearBaseId, OffhandLookId>> = {
  shieldWood: 'shield_wood',
  shieldTower: 'shield_tower',
  bucklerSun: 'buckler_sun',
  shieldHoly: 'shield_holy',
  spellbook: 'book_spell',
  tomeArcane: 'tome_arcane',
  quiverLeather: 'quiver_leather',
  quiverHunter: 'quiver_hunter',
  knifeParry: 'knife_parry',
  knifeThrowing: 'knife_throwing',
};

/** Head items → hat looks. */
export const ITEM_HAT: Partial<Record<GearBaseId, HatLookId>> = {
  helmIron: 'helm_iron',
  helmHorned: 'helm_horned',
  helmCaravan: 'helm_caravan',
  hatCloth: 'hat_cloth',
  hatWizard: 'hat_wizard',
  headbandLeather: 'headband_leather',
  headbandBandit: 'headband_bandit',
  circletSilver: 'circlet_silver',
  capMushroom: 'cap_mushroom',
  crownSlime: 'crown_slime',
  veilQueen: 'veil_queen',
  hatChief: 'hat_chief',
  hoodLeather: 'hood_leather',
  hoodShadow: 'hood_shadow',
  hoodSun: 'hood_sun',
  hatFeather: 'hat_feather',
};

/** Body, legs and feet items → outfit palettes. One set = one outfit. */
export const ITEM_OUTFIT: Partial<Record<GearBaseId, OutfitLookId>> = {
  armorIron: 'iron',
  greavesIron: 'iron',
  bootsIron: 'iron',
  robeCloth: 'robe',
  tunicLeather: 'leather',
  bootsLeather: 'leather',
  pantsCloth: 'plain',
  // Caravan Guard set
  armorCaravan: 'caravan',
  bootsCaravan: 'caravan',
  // Rares and legendaries
  cloakWagon: 'wagon',
  cloakForest: 'forest',
  cloakSpore: 'spore',
  coatChief: 'chief',
  pantsTraveler: 'traveler',
  greavesMoss: 'moss',
  bootsSwift: 'swift',
  bootsWind: 'wind',
  bootsAlpha: 'alpha',
  armorPlate: 'plate',
  greavesPlate: 'plate',
  robeArcane: 'arcane',
  pantsSilk: 'silk',
  // Classes that are not playable yet
  robeLinen: 'linen',
  vestRanger: 'ranger',
  pantsRanger: 'ranger',
  vestShadow: 'shadow',
  bootsSoft: 'shadow',
  robeHoly: 'holy',
  pantsBlessed: 'holy',
};

// ---------------------------------------------------------------- the hero's visible gear

/**
 * What a hero shows. null = nothing worn there (or a piece with no look yet), which shows the class's own look:
 * CLASS_GEAR_LOOK below. The run, the village and the previews all draw from this.
 */
export interface GearLook {
  weapon: WeaponLookId | null;
  offhand: OffhandLookId | null;
  hat: HatLookId | null;
  body: OutfitLookId | null;
  legs: OutfitLookId | null;
  feet: OutfitLookId | null;
}

export const NO_GEAR_LOOK: GearLook = { weapon: null, offhand: null, hat: null, body: null, legs: null, feet: null };

/** The look each class's own art already has (null hat: the Warrior's sheets have no hat). */
export const CLASS_GEAR_LOOK: Record<ClassId, { weapon: WeaponLookId; offhand: OffhandLookId | null; hat: HatLookId | null; outfit: OutfitLookId }> = {
  warrior: { weapon: 'sword_iron', offhand: 'shield_wood', hat: null, outfit: 'iron' },
  mage: { weapon: 'staff_oak', offhand: null, hat: 'hat_cloth', outfit: 'robe' },
};

const KEY_PARTS: readonly (keyof GearLook)[] = ['weapon', 'offhand', 'hat', 'body', 'legs', 'feet'];

/** Stable short text for a gear look, used to name its textures ('-' for the class's own look). */
export function gearLookKey(look: GearLook): string {
  return KEY_PARTS.map((part) => look[part] ?? '-').join('.');
}

const pick = <T extends string>(table: Record<string, unknown>, value: unknown): T | null =>
  typeof value === 'string' && value in table ? (value as T) : null;

/** Reads a gear look from untrusted data (the network), dropping anything unknown. */
export function cleanGearLook(value: unknown): GearLook {
  const v = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  return {
    weapon: pick<WeaponLookId>(WEAPON_LOOKS, v.weapon),
    offhand: pick<OffhandLookId>(OFFHAND_LOOKS, v.offhand),
    hat: pick<HatLookId>(HAT_LOOKS, v.hat),
    body: pick<OutfitLookId>(OUTFIT_LOOKS, v.body),
    legs: pick<OutfitLookId>(OUTFIT_LOOKS, v.legs),
    feet: pick<OutfitLookId>(OUTFIT_LOOKS, v.feet),
  };
}

/** File names (without .png) Codex art can arrive under; the game uses each one the moment it exists. */
export function weaponArtFile(id: WeaponLookId): string {
  return `wpn_${id}`;
}
export function hatArtFile(id: HatLookId): string {
  return `hat_${id.replace(/^hat_/, '')}`;
}
export function offhandArtFile(id: OffhandLookId): string {
  return `off_${id}`;
}

/**
 * Future hooks, not drawn yet (docs/06 "แสดงของที่สวมบนตัวละคร"):
 * - enhancement glow: a weapon at +7 or more glows, at +10 it burns or rings the ground. The tier comes from
 *   the worn weapon's `plus`; add it to GearLook (and gearLookKey) when the effect is built.
 * - a back layer (wings, special capes) drawn behind the body. Wings are cosmetic gacha only: never stats.
 */
export const GLOW_FROM_PLUS = { glow: 7, blaze: 10 } as const;
